import type { Credentials, RoomAction, RoomState } from "./multiplayer";

export type Result<T> = { ok: true; value: T } | { ok: false; error: string };
export type ClientEvents = {
  "room:create": (input: { name: string }, reply: (result: Result<Credentials>) => void) => void;
  "room:join": (input: { roomId: string; name?: string; token?: string }, reply: (result: Result<Credentials>) => void) => void;
  "room:action": (action: RoomAction, reply: (result: Result<null>) => void) => void;
};
export type ServerEvents = {
  "room:state": (state: RoomState) => void;
  "room:expired": () => void;
};
