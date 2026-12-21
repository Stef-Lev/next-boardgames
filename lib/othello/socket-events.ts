import type { Board, Position, Player } from "./othello";
import type { LobbyClientEvents, LobbyServerEvents } from "../shared/player-lobby";

export type RoomPlayer = { name: string; connected: boolean };
export type Seat = { roomId: string; player: Player };
export type RoomState = {
  roomId: string;
  board: Board;
  turn: Player | null;
  players: [RoomPlayer, RoomPlayer];
};
export type Result<T> = { ok: true; value: T } | { ok: false; error: string };

export type ClientEvents = LobbyClientEvents & {
  "room:create": (input: { name: string; color: Player }, reply: (result: Result<Seat>) => void) => void;
  "room:join": (input: { roomId: string; name: string }, reply: (result: Result<Seat>) => void) => void;
  "room:move": (position: Position, reply: (result: Result<null>) => void) => void;
};

export type ServerEvents = LobbyServerEvents & {
  "lobby:match-found": (seat: Seat) => void;
  "room:state": (state: RoomState) => void;
};
