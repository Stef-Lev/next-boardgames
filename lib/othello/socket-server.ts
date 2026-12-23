import { randomBytes } from "node:crypto";
import type { Namespace } from "socket.io";
import { createBoard, nextPlayer, playMove, type Board, type Player } from "./othello";
import type { ClientEvents, Result, RoomState, Seat, ServerEvents } from "./socket-events";
import { registerPlayerLobby, type LobbyClientEvents, type LobbyServerEvents } from "../shared/player-lobby";

type GameNamespace = Namespace<ClientEvents, ServerEvents>;
type Room = {
  id: string;
  board: Board;
  turn: Player | null;
  players: [{ id: string; name: string; connected: boolean }, { id: string; name: string; connected: boolean }];
};

const ROOM_CODE_LENGTH = 5;

export function registerOthelloSockets(io: GameNamespace) {
    const rooms = new Map<string, Room>();
    const lobby = registerPlayerLobby(io as unknown as Namespace<LobbyClientEvents, LobbyServerEvents, Record<string, never>>, {
      isBusy: (socketId) => Array.from(rooms.values()).some((room) => room.players.some((player) => player.id === socketId)),
      startMatch: async (fromId, toId, names) => {
        const from = io.sockets.get(fromId);
        const to = io.sockets.get(toId);
        if (!from || !to) throw new Error("That player is no longer available.");
        let id = "";
        do {
          id = randomBytes(3).toString("hex").toUpperCase().slice(0, ROOM_CODE_LENGTH);
        } while (rooms.has(id));
        const room: Room = {
          id,
          board: createBoard(),
          turn: 1,
          players: names.fromColor === 1
            ? [{ id: fromId, name: names.from, connected: true }, { id: toId, name: names.to, connected: true }]
            : [{ id: toId, name: names.to, connected: true }, { id: fromId, name: names.from, connected: true }],
        };
        rooms.set(id, room);
        await Promise.all([from.join(id), to.join(id)]);
        from.emit("lobby:match-found", { roomId: id, player: names.fromColor } satisfies Seat);
        to.emit("lobby:match-found", { roomId: id, player: names.fromColor === 1 ? 2 : 1 } satisfies Seat);
        publish(room);
      },
    });

    function state(room: Room): RoomState {
      return {
        roomId: room.id,
        board: room.board,
        turn: room.turn,
        players: room.players.map(({ name, connected }) => ({ name, connected })) as RoomState["players"],
      };
    }

    function publish(room: Room) {
      io.to(room.id).emit("room:state", state(room));
    }

    function roomFailure<T>(reply: (result: Result<T>) => void, error: unknown) {
      const message = error instanceof Error ? error.message : "The game server could not complete that request.";
      reply({ ok: false, error: message });
    }

    io.on("connection", (client) => {
      client.on("room:create", async (input, reply) => {
        if (typeof reply !== "function") return;
        try {
          if (lobby.isPending(client.id)) throw new Error("Cancel your player request before creating a room.");
          const name = input?.name?.trim();
          if (!name) throw new Error("Enter your name first.");
          if (name.length > 20) throw new Error("Names must be 20 characters or fewer.");
          const color = input?.color;
          if (color !== 1 && color !== 2) throw new Error("Choose black or white.");
          let id = "";
          do {
            id = randomBytes(3).toString("hex").toUpperCase().slice(0, ROOM_CODE_LENGTH);
          } while (rooms.has(id));
          const host = { id: client.id, name, connected: true };
          const waiting = () => ({ id: "", name: "Waiting for player", connected: false });
          const room: Room = {
            id,
            board: createBoard(),
            turn: 1,
            players: color === 1 ? [host, waiting()] : [waiting(), host],
          };
          rooms.set(id, room);
          await client.join(id);
          reply({ ok: true, value: { roomId: id, player: color } });
          publish(room);
        } catch (error) {
          roomFailure(reply, error);
        }
      });

      client.on("room:join", async (input, reply) => {
        if (typeof reply !== "function") return;
        try {
          if (lobby.isPending(client.id)) throw new Error("Cancel your player request before joining a room.");
          const id = input?.roomId?.trim().toUpperCase();
          const name = input?.name?.trim();
          if (!name) throw new Error("Enter your name first.");
          if (name.length > 20) throw new Error("Names must be 20 characters or fewer.");
          const room = id ? rooms.get(id) : undefined;
          if (!room) throw new Error("That room could not be found.");
          const playerIndex = room.players.findIndex(({ id: playerId }) => !playerId);
          if (playerIndex === -1) throw new Error("That room is already full.");
          if (room.players.some(({ id: playerId }) => playerId === client.id)) {
            throw new Error("You cannot join your own room.");
          }
          room.players[playerIndex] = { id: client.id, name, connected: true };
          await client.join(room.id);
          reply({ ok: true, value: { roomId: room.id, player: (playerIndex + 1) as Player } });
          publish(room);
        } catch (error) {
          roomFailure(reply, error);
        }
      });

      client.on("room:move", (position, reply) => {
        if (typeof reply !== "function") return;
        try {
          const room = Array.from(rooms.values()).find((candidate) => candidate.players.some((player) => player.id === client.id));
          if (!room) throw new Error("Join a room before moving.");
          if (room.players.some((player) => !player.connected)) throw new Error("Both players must be connected to play.");
          const player = room.players.findIndex((entry) => entry.id === client.id);
          if (player < 0 || room.turn !== player + 1) throw new Error("It is not your turn.");
          const row = position?.row;
          const col = position?.col;
          if (!Number.isInteger(row) || !Number.isInteger(col) || row < 0 || row > 7 || col < 0 || col > 7) {
            throw new Error("Choose a square on the board.");
          }
          const current = player + 1 as Player;
          room.board = playMove(room.board, current, row, col);
          room.turn = nextPlayer(room.board, current);
          reply({ ok: true, value: null });
          publish(room);
        } catch (error) {
          roomFailure(reply, error);
        }
      });

      client.on("disconnect", () => {
        for (const [id, room] of rooms) {
          const player = room.players.find((entry) => entry.id === client.id);
          if (!player) continue;
          player.connected = false;
          if (room.players.filter(({ id: playerId }) => playerId).length === 1) rooms.delete(id);
          else publish(room);
        }
      });
    });
}
