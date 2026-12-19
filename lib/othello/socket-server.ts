import { randomBytes } from "node:crypto";
import type { Namespace } from "socket.io";
import { createBoard, nextPlayer, playMove, type Board, type Player } from "./othello";
import type { ClientEvents, Result, RoomState, ServerEvents } from "./socket-events";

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
