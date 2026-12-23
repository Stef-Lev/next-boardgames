import type { Credentials, LobbyPlayer, RoomAction, RoomState } from "./multiplayer";

export type Result<T> = { ok: true; value: T } | { ok: false; error: string };
export type ClientEvents = {
  "lobby:register": (input: { name: string }, reply: (result: Result<null>) => void) => void;
  "lobby:leave": (reply: (result: Result<null>) => void) => void;
  "lobby:challenge": (input: { targetId: string }, reply: (result: Result<{ challengeId: string }>) => void) => void;
  "lobby:respond": (input: { challengeId: string; accept: boolean }, reply: (result: Result<null>) => void) => void;
  "lobby:cancel-challenge": (input: { challengeId: string }, reply: (result: Result<null>) => void) => void;
  "room:create": (input: { name: string }, reply: (result: Result<Credentials>) => void) => void;
  "room:join": (input: { roomId: string; name?: string; token?: string }, reply: (result: Result<Credentials>) => void) => void;
  "room:action": (action: RoomAction, reply: (result: Result<null>) => void) => void;
};
export type ServerEvents = {
  "lobby:players": (players: LobbyPlayer[]) => void;
  "lobby:incoming-challenge": (challenge: { challengeId: string; from: { name: string } }) => void;
  "lobby:challenge-result": (result: { challengeId: string; status: "declined" | "unavailable" | "cancelled" }) => void;
  "lobby:match-found": (credentials: Credentials) => void;
  "room:state": (state: RoomState) => void;
};
