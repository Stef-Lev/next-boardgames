import { randomBytes, randomInt } from "node:crypto";
import {
  categories,
  isGameOver,
  newGame,
  roll,
  score,
  scoreOptions,
  toggleHold,
  type Category,
  type Face,
  type Game,
} from "./yahtzee";

export type PlayerIndex = 0 | 1;
export type PlayerProfile = { name: string };
export type LobbyPlayer = PlayerProfile & { id: string };
export type RoomPlayer = PlayerProfile & { game: Game; connected: boolean };
export type RoomState = {
  id: string;
  players: RoomPlayer[];
  currentPlayer: PlayerIndex;
  finished: boolean;
  rematchSuggestions: [boolean, boolean];
};
export type Credentials = { roomId: string; token: string; player: PlayerIndex };
export type RoomAction =
  | { type: "roll" }
  | { type: "hold"; id: number }
  | { type: "score"; category: Category }
  | { type: "rematch" };

type Seat = RoomPlayer & { token: string; socketId: string | null };
type Room = {
  id: string;
  seats: Seat[];
  currentPlayer: PlayerIndex;
  rematchSuggestions: [boolean, boolean];
  lastEmptyAt: number | null;
};
const faces: Face[] = [1, 2, 3, 4, 5, 6];
const expiryMs = 60 * 60 * 1000;

export class RoomError extends Error {}

function nickname(value: unknown): string {
  if (typeof value !== "string" || value.trim().length < 1 || value.trim().length > 20) {
    throw new RoomError("Enter a nickname between 1 and 20 characters.");
  }
  return value.trim();
}

export function normalizeProfile(name: unknown): PlayerProfile {
  const playerName = nickname(name);
  return { name: playerName };
}

export class RoomStore {
  private rooms = new Map<string, Room>();

  create(name: unknown, socketId: string): Credentials {
    const profile = normalizeProfile(name);
    const room: Room = {
      id: randomBytes(16).toString("hex"),
      seats: [{ ...profile, game: newGame(), connected: true, token: randomBytes(24).toString("hex"), socketId }],
      currentPlayer: 0,
      rematchSuggestions: [false, false],
      lastEmptyAt: null,
    };
    this.rooms.set(room.id, room);
    return { roomId: room.id, token: room.seats[0].token, player: 0 };
  }

  join(id: unknown, name: unknown, token: unknown, socketId: string): Credentials {
    if (typeof id !== "string" || !/^[a-f0-9]{32}$/.test(id)) throw new RoomError("Invalid invite link.");
    const room = this.rooms.get(id);
    if (!room) throw new RoomError("This room no longer exists. Ask for a new invite.");
    if (room.lastEmptyAt !== null && Date.now() - room.lastEmptyAt >= expiryMs) {
      this.rooms.delete(id);
      throw new RoomError("This room no longer exists. Ask for a new invite.");
    }
    if (token !== undefined) {
      if (typeof token !== "string") throw new RoomError("Invalid player session.");
      const index = room.seats.findIndex((seat) => seat.token === token);
      if (index < 0) throw new RoomError("Your player session is no longer valid.");
      const seat = room.seats[index];
      seat.connected = true;
      seat.socketId = socketId;
      room.lastEmptyAt = null;
      return { roomId: id, token: seat.token, player: index === 0 ? 0 : 1 };
    }
    if (room.seats.length === 2) throw new RoomError("This room already has two players.");
    const seat: Seat = { ...normalizeProfile(name), game: newGame(), connected: true, token: randomBytes(24).toString("hex"), socketId };
    room.seats.push(seat);
    room.lastEmptyAt = null;
    return { roomId: id, token: seat.token, player: 1 };
  }

  state(id: string): RoomState {
    const room = this.rooms.get(id);
    if (!room) throw new RoomError("This room no longer exists.");
    return {
      id: room.id,
      players: room.seats.map(({ name, game, connected }) => ({ name, game, connected })),
      currentPlayer: room.currentPlayer,
      finished: room.seats.length === 2 && room.seats.every((seat) => isGameOver(seat.game)),
      rematchSuggestions: [...room.rematchSuggestions],
    };
  }

  act(id: string, player: PlayerIndex, socketId: string, action: unknown): RoomState {
    const room = this.rooms.get(id);
    if (!room || room.seats[player]?.socketId !== socketId) throw new RoomError("Your player session is no longer active.");
    if (action && typeof action === "object" && "type" in action && action.type === "rematch") {
      if (room.seats.length !== 2 || !room.seats.every((seat) => isGameOver(seat.game))) {
        throw new RoomError("A rematch can only be suggested after the game ends.");
      }
      room.rematchSuggestions[player] = true;
      if (room.rematchSuggestions.every(Boolean)) {
        for (const seat of room.seats) seat.game = newGame();
        room.currentPlayer = 0;
        room.rematchSuggestions = [false, false];
      }
      return this.state(id);
    }
    if (room.seats.length !== 2 || room.seats.some((seat) => !seat.connected)) {
      throw new RoomError("Both players must be connected to play.");
    }
    if (room.seats.every((seat) => isGameOver(seat.game))) throw new RoomError("This game has ended.");
    if (room.currentPlayer !== player) throw new RoomError("It is not your turn.");
    if (!action || typeof action !== "object" || !("type" in action)) throw new RoomError("Invalid action.");
    const seat = room.seats[player];
    if (action.type === "roll") {
      if (seat.game.rollsLeft === 0) throw new RoomError("No rolls left. Choose a score.");
      seat.game = roll(seat.game, Array.from({ length: 5 }, () => faces[randomInt(6)]));
    } else if (action.type === "hold") {
      if (!("id" in action) || typeof action.id !== "number" || !Number.isInteger(action.id) || action.id < 0 || action.id > 4 || seat.game.rollsLeft === 3) {
        throw new RoomError("Cannot hold that die.");
      }
      seat.game = toggleHold(seat.game, action.id);
    } else if (action.type === "score") {
      if (!("category" in action) || typeof action.category !== "string" || !categories.some((category) => category === action.category)) {
        throw new RoomError("Invalid scoring category.");
      }
      const category = categories.find((item) => item === action.category);
      if (!category || seat.game.dice.some((die) => die.value === null)) throw new RoomError("Roll before choosing a score.");
      if (scoreOptions(seat.game)[category] === undefined) throw new RoomError("That score is unavailable.");
      seat.game = score(seat.game, category);
      room.currentPlayer = player === 0 ? 1 : 0;
    } else {
      throw new RoomError("Invalid action.");
    }
    return this.state(id);
  }

  disconnect(id: string, player: PlayerIndex, socketId: string): boolean {
    const room = this.rooms.get(id);
    const seat = room?.seats[player];
    if (!room || !seat || seat.socketId !== socketId) return false;
    seat.connected = false;
    seat.socketId = null;
    if (room.seats.every((item) => !item.connected)) room.lastEmptyAt = Date.now();
    return true;
  }

  prune(now = Date.now()): void {
    for (const [id, room] of Array.from(this.rooms)) {
      if (room.lastEmptyAt !== null && now - room.lastEmptyAt >= expiryMs) this.rooms.delete(id);
    }
  }
}
