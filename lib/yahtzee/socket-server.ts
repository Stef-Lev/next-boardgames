import { randomBytes } from "node:crypto";
import type { Namespace } from "socket.io";
import { normalizeProfile, RoomError, RoomStore, type Credentials, type LobbyPlayer } from "./multiplayer";
import type { ClientEvents, Result, ServerEvents } from "./socket-events";

type GameNamespace = Namespace<ClientEvents, ServerEvents, Record<string, never>, { credentials?: Credentials }>;

export function registerYahtzeeSockets(io: GameNamespace) {
    const rooms = new RoomStore();
    const profiles = new Map<string, LobbyPlayer>();
    const challenges = new Map<string, { fromId: string; toId: string; timeout: ReturnType<typeof setTimeout> }>();
    const pendingBySocket = new Map<string, string>();
    setInterval(() => rooms.prune(), 60 * 60 * 1000).unref();

    const failure = <T,>(error: unknown): Result<T> => {
      if (error instanceof RoomError) return { ok: false, error: error.message };
      console.error("Multiplayer server error", error);
      return { ok: false, error: "The server could not complete that request." };
    };

    function broadcastLobby() {
      const players = Array.from(profiles.values()).filter((profile) => {
        const client = io.sockets.get(profile.id);
        return client && !client.data.credentials && !pendingBySocket.has(profile.id);
      });
      io.emit("lobby:players", players);
    }

    function clearChallenge(challengeId: string) {
      const challenge = challenges.get(challengeId);
      if (!challenge) return null;
      challenges.delete(challengeId);
      clearTimeout(challenge.timeout);
      pendingBySocket.delete(challenge.fromId);
      pendingBySocket.delete(challenge.toId);
      return challenge;
    }

    io.on("connection", (client) => {
      client.emit("lobby:players", []);

      client.on("lobby:register", (input, reply) => {
        if (typeof reply !== "function") return;
        try {
          if (client.data.credentials) throw new RoomError("You are already in a game.");
          if (pendingBySocket.has(client.id)) throw new RoomError("Finish your current player request first.");
          const profile = normalizeProfile(input?.name);
          profiles.set(client.id, { id: client.id, ...profile });
          reply({ ok: true, value: null });
          broadcastLobby();
        } catch (error) {
          reply(failure(error));
        }
      });

      client.on("lobby:leave", (reply) => {
        if (typeof reply !== "function") return;
        if (pendingBySocket.has(client.id)) {
          reply({ ok: false, error: "Finish your current player request first." });
          return;
        }
        profiles.delete(client.id);
        reply({ ok: true, value: null });
        broadcastLobby();
      });

      client.on("lobby:challenge", (input, reply) => {
        if (typeof reply !== "function") return;
        try {
          if (!profiles.has(client.id)) throw new RoomError("Choose your name first.");
          const targetId = input?.targetId;
          const target = typeof targetId === "string" ? io.sockets.get(targetId) : undefined;
          if (!target || !profiles.has(target.id) || target.data.credentials) {
            throw new RoomError("That player is no longer available.");
          }
          if (target.id === client.id) throw new RoomError("Choose another player.");
          if (pendingBySocket.has(client.id) || pendingBySocket.has(target.id)) {
            throw new RoomError("One of you already has a player request in progress.");
          }
          const challengeId = randomBytes(16).toString("hex");
          const fromProfile = profiles.get(client.id);
          if (!fromProfile) throw new RoomError("Choose your name first.");
          const timeout = setTimeout(() => {
            const expired = clearChallenge(challengeId);
            if (!expired) return;
            io.to(expired.fromId).emit("lobby:challenge-result", { challengeId, status: "unavailable" });
            io.to(expired.toId).emit("lobby:challenge-result", { challengeId, status: "unavailable" });
            broadcastLobby();
          }, 30_000);
          challenges.set(challengeId, { fromId: client.id, toId: target.id, timeout });
          pendingBySocket.set(client.id, challengeId);
          pendingBySocket.set(target.id, challengeId);
          reply({ ok: true, value: { challengeId } });
          target.emit("lobby:incoming-challenge", {
            challengeId,
            from: { name: fromProfile.name },
          });
          broadcastLobby();
        } catch (error) {
          reply(failure(error));
        }
      });

      client.on("lobby:cancel-challenge", (input, reply) => {
        if (typeof reply !== "function") return;
        const challengeId = input?.challengeId;
        const challenge = typeof challengeId === "string" ? challenges.get(challengeId) : undefined;
        if (!challenge || challenge.fromId !== client.id) {
          reply({ ok: false, error: "This player request is no longer available." });
          return;
        }
        clearChallenge(challengeId);
        io.to(challenge.toId).emit("lobby:challenge-result", { challengeId, status: "unavailable" });
        client.emit("lobby:challenge-result", { challengeId, status: "cancelled" });
        reply({ ok: true, value: null });
        broadcastLobby();
      });

      client.on("lobby:respond", async (input, reply) => {
        if (typeof reply !== "function") return;
        try {
          const challengeId = input?.challengeId;
          if (typeof input?.accept !== "boolean") throw new RoomError("Choose whether to accept the player request.");
          const challenge = typeof challengeId === "string" ? challenges.get(challengeId) : undefined;
          if (!challenge || challenge.toId !== client.id) throw new RoomError("This player request is no longer available.");
          const from = io.sockets.get(challenge.fromId);
          const fromProfile = profiles.get(challenge.fromId);
          const toProfile = profiles.get(challenge.toId);
          if (!from || !fromProfile || !toProfile || from.data.credentials || client.data.credentials) {
            clearChallenge(challengeId);
            from?.emit("lobby:challenge-result", { challengeId, status: "unavailable" });
            broadcastLobby();
            throw new RoomError("That player is no longer available.");
          }

          clearChallenge(challengeId);
          if (!input.accept) {
            from.emit("lobby:challenge-result", { challengeId, status: "declined" });
            reply({ ok: true, value: null });
            broadcastLobby();
            return;
          }

          const hostSeat = rooms.create(fromProfile.name, from.id);
          const guestSeat = rooms.join(hostSeat.roomId, toProfile.name, undefined, client.id);
          from.data.credentials = hostSeat;
          client.data.credentials = guestSeat;
          profiles.delete(from.id);
          profiles.delete(client.id);
          await Promise.all([from.join(hostSeat.roomId), client.join(hostSeat.roomId)]);
          from.emit("lobby:match-found", hostSeat);
          client.emit("lobby:match-found", guestSeat);
          reply({ ok: true, value: null });
          io.to(hostSeat.roomId).emit("room:state", rooms.state(hostSeat.roomId));
          broadcastLobby();
        } catch (error) {
          reply(failure(error));
        }
      });

      client.on("room:create", async (input, reply) => {
        if (typeof reply !== "function") return;
        try {
          if (client.data.credentials) throw new RoomError("You are already in a room.");
          if (pendingBySocket.has(client.id)) throw new RoomError("Cancel your player request before creating a room.");
          const credentials = rooms.create(input?.name, client.id);
          client.data.credentials = credentials;
          profiles.delete(client.id);
          await client.join(credentials.roomId);
          reply({ ok: true, value: credentials });
          io.to(credentials.roomId).emit("room:state", rooms.state(credentials.roomId));
          broadcastLobby();
        } catch (error) {
          reply(failure(error));
        }
      });

      client.on("room:join", async (input, reply) => {
        if (typeof reply !== "function") return;
        try {
          if (client.data.credentials) throw new RoomError("You are already in a room.");
          if (pendingBySocket.has(client.id)) throw new RoomError("Cancel your player request before joining a room.");
          const credentials = rooms.join(input?.roomId, input?.name, input?.token, client.id);
          client.data.credentials = credentials;
          profiles.delete(client.id);
          for (const other of Array.from(io.sockets.values())) {
            if (other.id !== client.id && other.data.credentials?.token === credentials.token) {
              other.disconnect(true);
            }
          }
          await client.join(credentials.roomId);
          reply({ ok: true, value: credentials });
          io.to(credentials.roomId).emit("room:state", rooms.state(credentials.roomId));
          broadcastLobby();
        } catch (error) {
          reply(failure(error));
        }
      });

      client.on("room:action", (action, reply) => {
        if (typeof reply !== "function") return;
        try {
          const credentials = client.data.credentials;
          if (!credentials) throw new RoomError("Join a room first.");
          const state = rooms.act(credentials.roomId, credentials.player, client.id, action);
          reply({ ok: true, value: null });
          io.to(credentials.roomId).emit("room:state", state);
        } catch (error) {
          reply(failure(error));
        }
      });

      client.on("disconnect", () => {
        const challengeId = pendingBySocket.get(client.id);
        if (challengeId) {
          const challenge = clearChallenge(challengeId);
          const otherId = challenge?.fromId === client.id ? challenge.toId : challenge?.fromId;
          if (otherId) {
            io.to(otherId).emit("lobby:challenge-result", { challengeId, status: "unavailable" });
          }
        }
        profiles.delete(client.id);
        const credentials = client.data.credentials;
        if (credentials && rooms.disconnect(credentials.roomId, credentials.player, client.id)) {
          io.to(credentials.roomId).emit("room:state", rooms.state(credentials.roomId));
        }
        broadcastLobby();
      });
    });
}
