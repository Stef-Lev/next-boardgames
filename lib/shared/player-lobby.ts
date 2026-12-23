import { randomBytes } from "node:crypto";
import type { Namespace } from "socket.io";

export type LobbyPlayer = { id: string; name: string };
export type IncomingChallenge = { challengeId: string; from: { name: string } };
export type LobbyResult<T> = { ok: true; value: T } | { ok: false; error: string };

export type LobbyClientEvents = {
  "lobby:register": (input: { name: string; color?: 1 | 2 }, reply: (result: LobbyResult<null>) => void) => void;
  "lobby:leave": (reply: (result: LobbyResult<null>) => void) => void;
  "lobby:challenge": (input: { targetId: string }, reply: (result: LobbyResult<{ challengeId: string }>) => void) => void;
  "lobby:respond": (input: { challengeId: string; accept: boolean }, reply: (result: LobbyResult<null>) => void) => void;
  "lobby:cancel-challenge": (input: { challengeId: string }, reply: (result: LobbyResult<null>) => void) => void;
};

export type LobbyServerEvents = {
  "lobby:players": (players: LobbyPlayer[]) => void;
  "lobby:incoming-challenge": (challenge: { challengeId: string; from: { name: string } }) => void;
  "lobby:challenge-result": (result: { challengeId: string; status: "declined" | "unavailable" | "cancelled" }) => void;
};

type LobbyNamespace = Namespace<LobbyClientEvents, LobbyServerEvents, Record<string, never>>;

function playerName(value: unknown): string {
  if (typeof value !== "string" || !value.trim()) throw new Error("Enter your name first.");
  if (value.trim().length > 20) throw new Error("Names must be 20 characters or fewer.");
  return value.trim();
}

export function registerPlayerLobby(
  io: LobbyNamespace,
  options: {
    isBusy: (socketId: string) => boolean;
    startMatch: (
      fromId: string,
      toId: string,
      names: { from: string; to: string; fromColor: 1 | 2 },
    ) => Promise<void>;
  },
) {
  const profiles = new Map<string, LobbyPlayer & { color: 1 | 2 }>();
  const challenges = new Map<string, { fromId: string; toId: string; timeout: ReturnType<typeof setTimeout> }>();
  const pendingBySocket = new Map<string, string>();

  function broadcastLobby() {
    const players = Array.from(profiles.values()).filter((profile) => {
      const client = io.sockets.get(profile.id);
      return client && !options.isBusy(profile.id) && !pendingBySocket.has(profile.id);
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
        if (options.isBusy(client.id)) throw new Error("You are already in a game.");
        if (pendingBySocket.has(client.id)) throw new Error("Finish your current player request first.");
        if (input?.color !== undefined && input.color !== 1 && input.color !== 2) throw new Error("Choose a valid color.");
        profiles.set(client.id, { id: client.id, name: playerName(input?.name), color: input?.color ?? 1 });
        reply({ ok: true, value: null });
        broadcastLobby();
      } catch (error) {
        reply({ ok: false, error: error instanceof Error ? error.message : "The lobby could not complete that request." });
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
        if (!profiles.has(client.id)) throw new Error("Choose your name first.");
        if (options.isBusy(client.id)) throw new Error("You are already in a game.");
        const targetId = input?.targetId;
        const target = typeof targetId === "string" ? io.sockets.get(targetId) : undefined;
        if (!target || !profiles.has(target.id) || options.isBusy(target.id)) {
          throw new Error("That player is no longer available.");
        }
        if (target.id === client.id) throw new Error("Choose another player.");
        if (pendingBySocket.has(client.id) || pendingBySocket.has(target.id)) {
          throw new Error("One of you already has a player request in progress.");
        }
        const fromProfile = profiles.get(client.id);
        if (!fromProfile) throw new Error("Choose your name first.");
        const challengeId = randomBytes(16).toString("hex");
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
        target.emit("lobby:incoming-challenge", { challengeId, from: { name: fromProfile.name } });
        broadcastLobby();
      } catch (error) {
        reply({ ok: false, error: error instanceof Error ? error.message : "The lobby could not complete that request." });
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
        if (typeof input?.accept !== "boolean") throw new Error("Choose whether to accept the player request.");
        const challengeId = input?.challengeId;
        const challenge = typeof challengeId === "string" ? challenges.get(challengeId) : undefined;
        if (!challenge || challenge.toId !== client.id) throw new Error("This player request is no longer available.");
        const from = io.sockets.get(challenge.fromId);
        const fromProfile = profiles.get(challenge.fromId);
        const toProfile = profiles.get(challenge.toId);
        if (!from || !fromProfile || !toProfile || options.isBusy(from.id) || options.isBusy(client.id)) {
          clearChallenge(challengeId);
          from?.emit("lobby:challenge-result", { challengeId, status: "unavailable" });
          broadcastLobby();
          throw new Error("That player is no longer available.");
        }
        clearChallenge(challengeId);
        if (!input.accept) {
          from.emit("lobby:challenge-result", { challengeId, status: "declined" });
          reply({ ok: true, value: null });
          broadcastLobby();
          return;
        }
        profiles.delete(from.id);
        profiles.delete(client.id);
        try {
          await options.startMatch(from.id, client.id, { from: fromProfile.name, to: toProfile.name, fromColor: fromProfile.color });
        } catch (error) {
          if (io.sockets.has(from.id) && !options.isBusy(from.id)) profiles.set(from.id, fromProfile);
          if (io.sockets.has(client.id) && !options.isBusy(client.id)) profiles.set(client.id, toProfile);
          broadcastLobby();
          throw error;
        }
        reply({ ok: true, value: null });
        broadcastLobby();
      } catch (error) {
        reply({ ok: false, error: error instanceof Error ? error.message : "The lobby could not complete that request." });
      }
    });

    client.on("disconnect", () => {
      const challengeId = pendingBySocket.get(client.id);
      if (challengeId) {
        const challenge = clearChallenge(challengeId);
        const otherId = challenge?.fromId === client.id ? challenge.toId : challenge?.fromId;
        if (otherId) io.to(otherId).emit("lobby:challenge-result", { challengeId, status: "unavailable" });
      }
      profiles.delete(client.id);
      broadcastLobby();
    });
  });

  return {
    isPending(socketId: string) {
      return pendingBySocket.has(socketId);
    },
  };
}
