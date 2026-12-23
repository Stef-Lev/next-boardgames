import { randomBytes } from "node:crypto";
import type { Namespace } from "socket.io";
import { newGame, playMove, type Game, type Player } from "./connect4";
import type { ClientEvents, Rematch, Result, RoomState, Seat, ServerEvents } from "./socket-events";
import { registerPlayerLobby, type LobbyClientEvents, type LobbyServerEvents } from "../shared/player-lobby";

type GameNamespace = Namespace<ClientEvents, ServerEvents>;
type RoomPlayer = { name: string; token: string; socketId: string | null };
type Room = { id: string; game: Game; players: [RoomPlayer | null, RoomPlayer | null]; rematch: Rematch; touched: number };
const ROOM_TTL = 60 * 60 * 1000;

export function registerConnect4Sockets(io: GameNamespace) {
    const rooms = new Map<string, Room>();
    const lobby = registerPlayerLobby(io as unknown as Namespace<LobbyClientEvents, LobbyServerEvents, Record<string, never>>, {
      isBusy: (socketId) => Boolean(io.sockets.get(socketId)?.data.roomId),
      startMatch: async (fromId, toId, names) => {
        const from = io.sockets.get(fromId);
        const to = io.sockets.get(toId);
        if (!from || !to) throw new Error("That player is no longer available.");
        let id: string;
        do { id = randomBytes(3).toString("hex").toUpperCase(); } while (rooms.has(id));
        const fromPlayer = { name: names.from, token: randomBytes(24).toString("hex"), socketId: from.id };
        const toPlayer = { name: names.to, token: randomBytes(24).toString("hex"), socketId: to.id };
        const room: Room = {
          id, game: newGame(), players: names.fromColor === 1 ? [fromPlayer, toPlayer] : [toPlayer, fromPlayer],
          rematch: { from: null, declined: false }, touched: Date.now(),
        };
        rooms.set(id, room);
        from.data.roomId = id;
        to.data.roomId = id;
        await Promise.all([from.join(id), to.join(id)]);
        from.emit("lobby:match-found", { roomId: id, player: names.fromColor, token: fromPlayer.token });
        to.emit("lobby:match-found", { roomId: id, player: names.fromColor === 1 ? 2 : 1, token: toPlayer.token });
        publish(room);
      },
    });
    const timer = setInterval(() => {
      for (const [id, room] of rooms) {
        if (room.players.some((player) => !player?.socketId) && Date.now() - room.touched > ROOM_TTL) rooms.delete(id);
      }
    }, 60_000);
    timer.unref();

    function publish(room: Room) {
      const state: RoomState = {
        roomId: room.id, game: room.game, rematch: room.rematch,
        players: room.players.map((player) => player ? { name: player.name, connected: !!player.socketId } : null) as RoomState["players"],
      };
      io.to(room.id).emit("room:state", state);
    }

    function fail<T>(reply: (result: Result<T>) => void, error: unknown) {
      reply({ ok: false, error: error instanceof Error ? error.message : "The game server could not complete that request." });
    }

    io.on("connection", (client) => {
      function current(): { room: Room; index: number } {
        const room = rooms.get(client.data.roomId);
        const index = room?.players.findIndex((player) => player?.socketId === client.id) ?? -1;
        if (!room || index < 0) throw new Error("Join a room first.");
        return { room, index };
      }
      function validateName(name: unknown): string {
        if (typeof name !== "string" || !name.trim()) throw new Error("Enter your name first.");
        if (name.trim().length > 20) throw new Error("Names must be 20 characters or fewer.");
        return name.trim();
      }
      async function takeSeat(room: Room, index: number, player: RoomPlayer, reply: (result: Result<Seat>) => void) {
        if (client.data.roomId) throw new Error("You are already in a room.");
        player.socketId = client.id;
        room.players[index] = player;
        room.touched = Date.now();
        client.data.roomId = room.id;
        await client.join(room.id);
        reply({ ok: true, value: { roomId: room.id, player: (index + 1) as Player, token: player.token } });
        publish(room);
      }

      client.on("room:create", async (input, reply) => {
        if (typeof reply !== "function") return;
        try {
          if (lobby.isPending(client.id)) throw new Error("Cancel your player request before creating a room.");
          const name = validateName(input?.name);
          const color = input?.color;
          if (color !== 1 && color !== 2) throw new Error("Choose red or yellow.");
          if (client.data.roomId) throw new Error("You are already in a room.");
          let id: string;
          do { id = randomBytes(3).toString("hex").toUpperCase(); } while (rooms.has(id));
          const room: Room = { id, game: newGame(), players: [null, null], rematch: { from: null, declined: false }, touched: Date.now() };
          rooms.set(id, room);
          await takeSeat(room, color - 1, { name, token: randomBytes(24).toString("hex"), socketId: null }, reply);
        } catch (error) { fail(reply, error); }
      });
      client.on("room:join", async (input, reply) => {
        if (typeof reply !== "function") return;
        try {
          if (lobby.isPending(client.id)) throw new Error("Cancel your player request before joining a room.");
          const name = validateName(input?.name);
          const id = typeof input?.roomId === "string" ? input.roomId.trim().toUpperCase() : "";
          const room = rooms.get(id);
          if (!room) throw new Error("That room could not be found.");
          const index = room.players.findIndex((player) => !player);
          if (index === -1) throw new Error("That room is already full.");
          await takeSeat(room, index, { name, token: randomBytes(24).toString("hex"), socketId: null }, reply);
        } catch (error) { fail(reply, error); }
      });
      client.on("room:resume", async (seat, reply) => {
        if (typeof reply !== "function") return;
        try {
          const room = typeof seat?.roomId === "string" ? rooms.get(seat.roomId) : undefined;
          const index: number = seat?.player === 1 ? 0 : seat?.player === 2 ? 1 : -1;
          const player = room?.players[index as 0 | 1];
          if (!room || !player || typeof seat.token !== "string" || player.token !== seat.token) throw new Error("Your room has expired. Please start a new game.");
          if (player.socketId) throw new Error("This player is already connected.");
          await takeSeat(room, index, player, reply);
        } catch (error) { fail(reply, error); }
      });
      client.on("room:move", (column, reply) => {
        if (typeof reply !== "function") return;
        try {
          const { room, index } = current();
          if (!room.players.every((player) => player?.socketId)) throw new Error("Both players must be connected.");
          if (room.game.turn !== index + 1) throw new Error("It is not your turn.");
          room.game = playMove(room.game, column);
          room.touched = Date.now();
          reply({ ok: true, value: null });
          publish(room);
        } catch (error) { fail(reply, error); }
      });
      client.on("room:rematch", (reply) => {
        if (typeof reply !== "function") return;
        try {
          const { room, index } = current();
          if (!room.game.winner && !room.game.draw) throw new Error("Finish the game before requesting a rematch.");
          if (!room.players.every((player) => player?.socketId)) throw new Error("Both players must be connected.");
          room.rematch = { from: (index + 1) as Player, declined: false };
          room.touched = Date.now();
          reply({ ok: true, value: null });
          publish(room);
        } catch (error) { fail(reply, error); }
      });
      client.on("room:rematch-response", (accept, reply) => {
        if (typeof reply !== "function") return;
        try {
          const { room, index } = current();
          if (!room.rematch.from || room.rematch.from === index + 1) throw new Error("There is no rematch request to answer.");
          if (!room.players.every((player) => player?.socketId)) throw new Error("Both players must be connected.");
          if (accept === true) { room.game = newGame(); room.rematch = { from: null, declined: false }; }
          else room.rematch = { from: null, declined: true };
          room.touched = Date.now();
          reply({ ok: true, value: null });
          publish(room);
        } catch (error) { fail(reply, error); }
      });
      client.on("disconnect", () => {
        try {
          const { room } = current();
          const player = room.players.find((entry) => entry?.socketId === client.id);
          if (player) player.socketId = null;
          room.touched = Date.now();
          publish(room);
        } catch {
          // A connection can close before joining a room.
        }
      });
    });
}
