import { randomBytes } from "node:crypto";
import { canPlace, cells, defeated, fire, FLEET, isSunk, samePosition, SIZE, type Board, type Position, type Ship } from "./battleship";

export type PlayerIndex = 0 | 1;
export type Credentials = { roomId: string; token: string; player: PlayerIndex };
export type RoomPlayer = { name: string; connected: boolean; ready: boolean };
export type LastShot = { sequence: number; player: PlayerIndex; position: Position; hit: boolean; sunk: string | null };
export type RoomState = {
  id: string;
  players: RoomPlayer[];
  phase: "setup" | "playing" | "finished";
  turn: PlayerIndex | null;
  winner: PlayerIndex | null;
  own: Board;
  opponent: Board;
  lastShot: LastShot | null;
  rematch: [boolean, boolean];
};
export type RoomAction =
  | { type: "ready"; ships: Ship[] }
  | { type: "shot"; position: Position }
  | { type: "rematch" };

type Seat = { name: string; token: string; socketId: string | null; board: Board | null };
type Room = {
  id: string;
  seats: Seat[];
  phase: RoomState["phase"];
  turn: PlayerIndex | null;
  winner: PlayerIndex | null;
  lastShot: LastShot | null;
  sequence: number;
  rematch: [boolean, boolean];
  abandonedAt: number | null;
};

const expiryMs = 60 * 60 * 1000;
export class RoomError extends Error {}

function playerName(value: unknown): string {
  if (typeof value !== "string" || value.trim().length < 1 || value.trim().length > 20) {
    throw new RoomError("Enter a name between 1 and 20 characters.");
  }
  return value.trim();
}

function fleet(value: unknown): Ship[] {
  if (!Array.isArray(value) || value.length !== FLEET.length) throw new RoomError("Place all five ships.");
  const ships: Ship[] = [];
  for (const item of value) {
    if (!item || typeof item !== "object") throw new RoomError("Invalid fleet.");
    const spec = FLEET.find((entry) => entry.name === item.name);
    if (!spec || item.length !== spec.length || ships.some((ship) => ship.name === spec.name) ||
        (item.orientation !== "horizontal" && item.orientation !== "vertical") ||
        !item.start || typeof item.start !== "object" ||
        !Number.isInteger(item.start.row) || !Number.isInteger(item.start.col)) {
      throw new RoomError("Invalid fleet.");
    }
    const ship: Ship = { ...spec, orientation: item.orientation, start: { row: item.start.row, col: item.start.col } };
    if (!canPlace(ships, ship)) throw new RoomError("Ships must fit on the board without overlapping.");
    ships.push(ship);
  }
  return ships;
}

export class RoomStore {
  private rooms = new Map<string, Room>();

  create(name: unknown, socketId: string): Credentials {
    const seat: Seat = { name: playerName(name), token: randomBytes(24).toString("hex"), socketId, board: null };
    const id = randomBytes(16).toString("hex");
    this.rooms.set(id, {
      id, seats: [seat], phase: "setup", turn: null, winner: null,
      lastShot: null, sequence: 0, rematch: [false, false], abandonedAt: Date.now(),
    });
    return { roomId: id, player: 0, token: seat.token };
  }

  join(id: unknown, name: unknown, token: unknown, socketId: string): Credentials {
    if (typeof id !== "string" || !/^[a-f0-9]{32}$/.test(id)) throw new RoomError("Invalid invite link.");
    const room = this.rooms.get(id);
    if (!room || (room.abandonedAt !== null && Date.now() - room.abandonedAt >= expiryMs)) {
      throw new RoomError("This room has expired. Ask for a new invite.");
    }
    if (token !== undefined) {
      if (typeof token !== "string") throw new RoomError("Invalid player session.");
      const index = room.seats.findIndex((seat) => seat.token === token);
      if (index < 0) throw new RoomError("Your player session is no longer valid.");
      room.seats[index].socketId = socketId;
      room.abandonedAt = room.seats.length === 2 && room.seats.every((seat) => seat.socketId) ? null : room.abandonedAt;
      return { roomId: id, player: index === 0 ? 0 : 1, token };
    }
    if (room.seats.length === 2) throw new RoomError("This room already has two players.");
    const seat: Seat = { name: playerName(name), token: randomBytes(24).toString("hex"), socketId, board: null };
    room.seats.push(seat);
    room.abandonedAt = room.seats.every((item) => item.socketId) ? null : room.abandonedAt;
    return { roomId: id, player: 1, token: seat.token };
  }

  private seat(id: string, player: PlayerIndex, socketId: string): { room: Room; seat: Seat } {
    const room = this.rooms.get(id);
    const seat = room?.seats[player];
    if (!room || !seat || seat.socketId !== socketId) throw new RoomError("Your player session is no longer active.");
    return { room, seat };
  }

  state(id: string, player: PlayerIndex, socketId: string): RoomState {
    const { room, seat } = this.seat(id, player, socketId);
    const opponent = room.seats[player === 0 ? 1 : 0]?.board;
    return {
      id: room.id,
      players: room.seats.map((item) => ({ name: item.name, connected: item.socketId !== null, ready: item.board !== null })),
      phase: room.phase, turn: room.turn, winner: room.winner,
      own: seat.board ?? { ships: [], shots: [] },
      opponent: opponent ? { ships: opponent.ships.filter((ship) => isSunk(ship, opponent.shots)), shots: opponent.shots } : { ships: [], shots: [] },
      lastShot: room.lastShot,
      rematch: [...room.rematch],
    };
  }

  act(id: string, player: PlayerIndex, socketId: string, action: unknown): void {
    const { room, seat } = this.seat(id, player, socketId);
    if (!action || typeof action !== "object" || !("type" in action)) throw new RoomError("Invalid action.");
    if (action.type === "ready") {
      if (room.phase !== "setup" || seat.board) throw new RoomError("Your fleet is already ready.");
      if (!("ships" in action)) throw new RoomError("Place all five ships.");
      seat.board = { ships: fleet(action.ships), shots: [] };
      if (room.seats.length === 2 && room.seats.every((item) => item.board)) {
        room.phase = "playing";
        room.turn = 0;
      }
      return;
    }
    if (action.type === "rematch") {
      if (room.phase !== "finished") throw new RoomError("A rematch is available after the battle.");
      room.rematch[player] = true;
      if (room.rematch.every(Boolean)) {
        for (const item of room.seats) item.board = null;
        room.phase = "setup";
        room.turn = null;
        room.winner = null;
        room.lastShot = null;
        room.rematch = [false, false];
      }
      return;
    }
    if (action.type !== "shot" || !("position" in action) || !action.position || typeof action.position !== "object" ||
        !("row" in action.position) || !("col" in action.position) ||
        typeof action.position.row !== "number" || typeof action.position.col !== "number") {
      throw new RoomError("Invalid action.");
    }
    if (room.seats.length !== 2 || room.seats.some((item) => !item.socketId)) throw new RoomError("Both players must be connected.");
    if (room.phase !== "playing" || room.turn !== player) throw new RoomError("It is not your turn.");
    const target = room.seats[player === 0 ? 1 : 0];
    if (!target.board) throw new RoomError("The opponent's fleet is not ready.");
    const position = { row: action.position.row, col: action.position.col };
    if (!Number.isInteger(position.row) || !Number.isInteger(position.col) ||
        position.row < 0 || position.row >= SIZE || position.col < 0 || position.col >= SIZE ||
        target.board.shots.some((shot) => samePosition(shot, position))) throw new RoomError("Choose an untried square on the board.");
    const next = fire(target.board, position);
    const shot = next.shots[next.shots.length - 1];
    const sunk = next.ships.find((ship) => cells(ship).some((cell) => samePosition(cell, position)) && isSunk(ship, next.shots));
    target.board = next;
    room.sequence += 1;
    room.lastShot = { sequence: room.sequence, player, position, hit: shot.hit, sunk: sunk?.name ?? null };
    if (defeated(next)) {
      room.phase = "finished";
      room.winner = player;
      room.turn = null;
    } else if (!shot.hit) {
      room.turn = player === 0 ? 1 : 0;
    }
  }

  disconnect(id: string, player: PlayerIndex, socketId: string): boolean {
    const room = this.rooms.get(id);
    const seat = room?.seats[player];
    if (!room || !seat || seat.socketId !== socketId) return false;
    seat.socketId = null;
    room.abandonedAt = Date.now();
    return true;
  }

  prune(now = Date.now()): string[] {
    const expired: string[] = [];
    for (const [id, room] of this.rooms) {
      if (room.abandonedAt !== null && now - room.abandonedAt >= expiryMs) {
        this.rooms.delete(id);
        expired.push(id);
      }
    }
    return expired;
  }
}
