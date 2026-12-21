import type { Credentials, RoomAction, RoomState } from "./multiplayer";
import type { LobbyClientEvents, LobbyServerEvents } from "../shared/player-lobby";

export type Result<T> = { ok: true; value: T } | { ok: false; error: string };
export type ClientEvents = LobbyClientEvents & {
  "room:create": (input: { name: string }, reply: (result: Result<Credentials>) => void) => void;
  "room:join": (input: { roomId: string; name?: string; token?: string }, reply: (result: Result<Credentials>) => void) => void;
  "room:action": (action: RoomAction, reply: (result: Result<null>) => void) => void;
};
export type ServerEvents = LobbyServerEvents & {
  "lobby:match-found": (seat: Credentials) => void;
  "room:state": (state: RoomState) => void;
  "room:expired": () => void;
};
