import type { Board, Position, Player } from "./othello";

export type RoomPlayer = { name: string; connected: boolean };
export type RoomState = {
  roomId: string;
  board: Board;
  turn: Player | null;
  players: [RoomPlayer, RoomPlayer];
};
export type Result<T> = { ok: true; value: T } | { ok: false; error: string };

export type ClientEvents = {
  "room:create": (input: { name: string; color: Player }, reply: (result: Result<{ roomId: string; player: Player }>) => void) => void;
  "room:join": (input: { roomId: string; name: string }, reply: (result: Result<{ roomId: string; player: Player }>) => void) => void;
  "room:move": (position: Position, reply: (result: Result<null>) => void) => void;
};

export type ServerEvents = {
  "room:state": (state: RoomState) => void;
};
