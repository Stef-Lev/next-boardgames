import type { Game, Player } from "./connect4";

export type Result<T> = { ok: true; value: T } | { ok: false; error: string };
export type Seat = { roomId: string; player: Player; token: string };
export type Rematch = { from: Player | null; declined: boolean };
export type RoomState = {
  roomId: string;
  game: Game;
  players: [{ name: string; connected: boolean } | null, { name: string; connected: boolean } | null];
  rematch: Rematch;
};
export interface ClientEvents {
  "room:create": (input: { name: string; color: Player }, reply: (result: Result<Seat>) => void) => void;
  "room:join": (input: { name: string; roomId: string }, reply: (result: Result<Seat>) => void) => void;
  "room:resume": (seat: Seat, reply: (result: Result<Seat>) => void) => void;
  "room:move": (column: number, reply: (result: Result<null>) => void) => void;
  "room:rematch": (reply: (result: Result<null>) => void) => void;
  "room:rematch-response": (accept: boolean, reply: (result: Result<null>) => void) => void;
}
export interface ServerEvents {
  "room:state": (state: RoomState) => void;
}
