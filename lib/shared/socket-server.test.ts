// @vitest-environment node
import type { NextApiRequest, NextApiResponse } from "next";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { io, type Socket } from "socket.io-client";
import { expect, it } from "vitest";
import socketHandler from "../../pages/api/socket";
import { FLEET } from "../battleship/battleship";
import type { ClientEvents as BattleshipClientEvents, ServerEvents as BattleshipServerEvents } from "../battleship/socket-events";
import type { ClientEvents as Connect4ClientEvents, ServerEvents as Connect4ServerEvents } from "../connect-4/socket-events";
import type { ClientEvents as OthelloClientEvents, ServerEvents as OthelloServerEvents } from "../othello/socket-events";
import type { ClientEvents as YahtzeeClientEvents, ServerEvents as YahtzeeServerEvents } from "../yahtzee/socket-events";

it("keeps all four multiplayer games isolated on one Socket.IO server", async () => {
  const server = createServer({}, (request, response) => {
    if (request.url === "/api/socket") {
      socketHandler(request as NextApiRequest, response as NextApiResponse);
    } else {
      response.writeHead(404).end();
    }
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  const clients: { disconnect: () => void }[] = [];

  async function connect(namespace: string): Promise<Socket> {
    const client = io(`${url}${namespace}`, { transports: ["websocket"], forceNew: true });
    clients.push(client);
    await new Promise<void>((resolve, reject) => {
      client.once("connect", resolve);
      client.once("connect_error", reject);
    });
    return client;
  }

  try {
    expect((await fetch(`${url}/api/socket`)).status).toBe(200);

    const yahtzeeAlice = await connect("/yahtzee") as Socket<YahtzeeServerEvents, YahtzeeClientEvents>;
    const yahtzeeBob = await connect("/yahtzee") as Socket<YahtzeeServerEvents, YahtzeeClientEvents>;
    const yahtzeeCreated = await yahtzeeAlice.timeout(5000).emitWithAck("room:create", { name: "Alice" });
    expect(yahtzeeCreated.ok).toBe(true);
    if (!yahtzeeCreated.ok) throw new Error(yahtzeeCreated.error);
    const yahtzeeState = new Promise<Parameters<YahtzeeServerEvents["room:state"]>[0]>((resolve) => {
      yahtzeeBob.once("room:state", resolve);
    });
    expect((await yahtzeeBob.timeout(5000).emitWithAck("room:join", {
      roomId: yahtzeeCreated.value.roomId,
      name: "Bob",
    })).ok).toBe(true);
    expect((await yahtzeeState).players.map(({ name }) => name)).toEqual(["Alice", "Bob"]);
    expect((await yahtzeeAlice.timeout(5000).emitWithAck("room:action", { type: "roll" })).ok).toBe(true);

    const lobbyAlice = await connect("/yahtzee") as Socket<YahtzeeServerEvents, YahtzeeClientEvents>;
    const lobbyBob = await connect("/yahtzee") as Socket<YahtzeeServerEvents, YahtzeeClientEvents>;
    expect((await lobbyAlice.timeout(5000).emitWithAck("lobby:register", { name: "Alice" })).ok).toBe(true);
    expect((await lobbyAlice.timeout(5000).emitWithAck("lobby:leave")).ok).toBe(true);
    expect((await lobbyAlice.timeout(5000).emitWithAck("lobby:challenge", { targetId: "missing" })).ok).toBe(false);
    expect((await lobbyAlice.timeout(5000).emitWithAck("lobby:register", { name: "Alice" })).ok).toBe(true);
    const incomingChallenge = new Promise<Parameters<YahtzeeServerEvents["lobby:incoming-challenge"]>[0]>((resolve) => {
      lobbyBob.once("lobby:incoming-challenge", resolve);
    });
    expect((await lobbyBob.timeout(5000).emitWithAck("lobby:register", { name: "Bob" })).ok).toBe(true);
    if (!lobbyBob.id) throw new Error("The lobby connection has no player id.");
    const challenge = await lobbyAlice.timeout(5000).emitWithAck("lobby:challenge", { targetId: lobbyBob.id });
    expect(challenge.ok).toBe(true);
    if (!challenge.ok) throw new Error(challenge.error);
    expect((await lobbyAlice.timeout(5000).emitWithAck("lobby:leave")).ok).toBe(false);
    expect((await incomingChallenge).from.name).toBe("Alice");
    const aliceMatch = new Promise<Parameters<YahtzeeServerEvents["lobby:match-found"]>[0]>((resolve) => {
      lobbyAlice.once("lobby:match-found", resolve);
    });
    const bobMatch = new Promise<Parameters<YahtzeeServerEvents["lobby:match-found"]>[0]>((resolve) => {
      lobbyBob.once("lobby:match-found", resolve);
    });
    const lobbyRoomState = new Promise<Parameters<YahtzeeServerEvents["room:state"]>[0]>((resolve) => {
      lobbyAlice.once("room:state", resolve);
    });
    expect((await lobbyBob.timeout(5000).emitWithAck("lobby:respond", {
      challengeId: challenge.value.challengeId,
      accept: true,
    })).ok).toBe(true);
    const [aliceSeat, bobSeat, lobbyState] = await Promise.all([aliceMatch, bobMatch, lobbyRoomState]);
    expect(aliceSeat.roomId).toBe(bobSeat.roomId);
    expect(lobbyState.players.map(({ name }) => name)).toEqual(["Alice", "Bob"]);

    const othelloAlice = await connect("/othello") as Socket<OthelloServerEvents, OthelloClientEvents>;
    const othelloBob = await connect("/othello") as Socket<OthelloServerEvents, OthelloClientEvents>;
    const othelloCreated = await othelloAlice.timeout(5000).emitWithAck("room:create", { name: "Alice", color: 1 });
    expect(othelloCreated.ok).toBe(true);
    if (!othelloCreated.ok) throw new Error(othelloCreated.error);
    expect((await othelloAlice.timeout(5000).emitWithAck("room:move", { row: 2, col: 3 })).ok).toBe(false);
    const othelloState = new Promise<Parameters<OthelloServerEvents["room:state"]>[0]>((resolve) => {
      othelloBob.once("room:state", resolve);
    });
    expect((await othelloBob.timeout(5000).emitWithAck("room:join", {
      roomId: othelloCreated.value.roomId,
      name: "Bob",
    })).ok).toBe(true);
    expect((await othelloState).players.map(({ name }) => name)).toEqual(["Alice", "Bob"]);
    expect((await othelloBob.timeout(5000).emitWithAck("room:move", { row: 2, col: 3 })).ok).toBe(false);
    expect((await othelloAlice.timeout(5000).emitWithAck("room:move", { row: 2, col: 3 })).ok).toBe(true);

    const othelloLobbyAlice = await connect("/othello") as Socket<OthelloServerEvents, OthelloClientEvents>;
    const othelloLobbyBob = await connect("/othello") as Socket<OthelloServerEvents, OthelloClientEvents>;
    expect((await othelloLobbyAlice.timeout(5000).emitWithAck("lobby:register", { name: "Online Alice", color: 2 })).ok).toBe(true);
    const othelloIncoming = new Promise<Parameters<OthelloServerEvents["lobby:incoming-challenge"]>[0]>((resolve) => {
      othelloLobbyBob.once("lobby:incoming-challenge", resolve);
    });
    expect((await othelloLobbyBob.timeout(5000).emitWithAck("lobby:register", { name: "Online Bob" })).ok).toBe(true);
    if (!othelloLobbyBob.id) throw new Error("The Othello lobby connection has no player id.");
    const othelloChallenge = await othelloLobbyAlice.timeout(5000).emitWithAck("lobby:challenge", { targetId: othelloLobbyBob.id });
    expect(othelloChallenge.ok).toBe(true);
    if (!othelloChallenge.ok) throw new Error(othelloChallenge.error);
    expect((await othelloIncoming).from.name).toBe("Online Alice");
    const othelloAliceMatch = new Promise<Parameters<OthelloServerEvents["lobby:match-found"]>[0]>((resolve) => {
      othelloLobbyAlice.once("lobby:match-found", resolve);
    });
    const othelloBobMatch = new Promise<Parameters<OthelloServerEvents["lobby:match-found"]>[0]>((resolve) => {
      othelloLobbyBob.once("lobby:match-found", resolve);
    });
    const othelloLobbyState = new Promise<Parameters<OthelloServerEvents["room:state"]>[0]>((resolve) => {
      othelloLobbyAlice.once("room:state", resolve);
    });
    expect((await othelloLobbyBob.timeout(5000).emitWithAck("lobby:respond", {
      challengeId: othelloChallenge.value.challengeId,
      accept: true,
    })).ok).toBe(true);
    const [othelloAliceSeat, othelloBobSeat, othelloMatchedState] = await Promise.all([othelloAliceMatch, othelloBobMatch, othelloLobbyState]);
    expect(othelloAliceSeat.roomId).toBe(othelloBobSeat.roomId);
    expect(othelloAliceSeat.player).toBe(2);
    expect(othelloBobSeat.player).toBe(1);
    expect(othelloMatchedState.players.map(({ name }) => name)).toEqual(["Online Bob", "Online Alice"]);
    expect((await othelloLobbyBob.timeout(5000).emitWithAck("room:move", { row: 2, col: 3 })).ok).toBe(true);

    const connect4Alice = await connect("/connect-4") as Socket<Connect4ServerEvents, Connect4ClientEvents>;
    const connect4Bob = await connect("/connect-4") as Socket<Connect4ServerEvents, Connect4ClientEvents>;
    const connect4Created = await connect4Alice.timeout(5000).emitWithAck("room:create", { name: "Alice", color: 1 });
    expect(connect4Created.ok).toBe(true);
    if (!connect4Created.ok) throw new Error(connect4Created.error);
    const connect4State = new Promise<Parameters<Connect4ServerEvents["room:state"]>[0]>((resolve) => {
      connect4Bob.once("room:state", resolve);
    });
    expect((await connect4Bob.timeout(5000).emitWithAck("room:join", {
      name: "Bob",
      roomId: connect4Created.value.roomId,
    })).ok).toBe(true);
    expect((await connect4State).players.map((player) => player?.name)).toEqual(["Alice", "Bob"]);
    expect((await connect4Bob.timeout(5000).emitWithAck("room:move", 3)).ok).toBe(false);
    expect((await connect4Alice.timeout(5000).emitWithAck("room:move", 3)).ok).toBe(true);

    const connect4LobbyAlice = await connect("/connect-4") as Socket<Connect4ServerEvents, Connect4ClientEvents>;
    const connect4LobbyBob = await connect("/connect-4") as Socket<Connect4ServerEvents, Connect4ClientEvents>;
    expect((await connect4LobbyAlice.timeout(5000).emitWithAck("lobby:register", { name: "Online Alice", color: 2 })).ok).toBe(true);
    expect((await connect4LobbyAlice.timeout(5000).emitWithAck("lobby:leave")).ok).toBe(true);
    expect((await connect4LobbyAlice.timeout(5000).emitWithAck("lobby:challenge", { targetId: "missing" })).ok).toBe(false);
    expect((await connect4LobbyAlice.timeout(5000).emitWithAck("lobby:register", { name: "Online Alice", color: 2 })).ok).toBe(true);
    const connect4Incoming = new Promise<Parameters<Connect4ServerEvents["lobby:incoming-challenge"]>[0]>((resolve) => {
      connect4LobbyBob.once("lobby:incoming-challenge", resolve);
    });
    expect((await connect4LobbyBob.timeout(5000).emitWithAck("lobby:register", { name: "Online Bob" })).ok).toBe(true);
    if (!connect4LobbyBob.id) throw new Error("The Connect Four lobby connection has no player id.");
    const connect4Challenge = await connect4LobbyAlice.timeout(5000).emitWithAck("lobby:challenge", { targetId: connect4LobbyBob.id });
    expect(connect4Challenge.ok).toBe(true);
    if (!connect4Challenge.ok) throw new Error(connect4Challenge.error);
    expect((await connect4LobbyAlice.timeout(5000).emitWithAck("lobby:leave")).ok).toBe(false);
    expect((await connect4Incoming).from.name).toBe("Online Alice");
    const connect4AliceMatch = new Promise<Parameters<Connect4ServerEvents["lobby:match-found"]>[0]>((resolve) => {
      connect4LobbyAlice.once("lobby:match-found", resolve);
    });
    const connect4BobMatch = new Promise<Parameters<Connect4ServerEvents["lobby:match-found"]>[0]>((resolve) => {
      connect4LobbyBob.once("lobby:match-found", resolve);
    });
    const connect4LobbyState = new Promise<Parameters<Connect4ServerEvents["room:state"]>[0]>((resolve) => {
      connect4LobbyAlice.once("room:state", resolve);
    });
    expect((await connect4LobbyBob.timeout(5000).emitWithAck("lobby:respond", {
      challengeId: connect4Challenge.value.challengeId,
      accept: true,
    })).ok).toBe(true);
    const [connect4AliceSeat, connect4BobSeat, connect4MatchedState] = await Promise.all([connect4AliceMatch, connect4BobMatch, connect4LobbyState]);
    expect(connect4AliceSeat.roomId).toBe(connect4BobSeat.roomId);
    expect(connect4AliceSeat.player).toBe(2);
    expect(connect4BobSeat.player).toBe(1);
    expect(connect4MatchedState.players.map((player) => player?.name)).toEqual(["Online Bob", "Online Alice"]);
    expect((await connect4LobbyBob.timeout(5000).emitWithAck("room:move", 3)).ok).toBe(true);

    const battleshipAlice = await connect("/battleship") as Socket<BattleshipServerEvents, BattleshipClientEvents>;
    const battleshipBob = await connect("/battleship") as Socket<BattleshipServerEvents, BattleshipClientEvents>;
    const battleshipCreated = await battleshipAlice.timeout(5000).emitWithAck("room:create", { name: "Alice" });
    expect(battleshipCreated.ok).toBe(true);
    if (!battleshipCreated.ok) throw new Error(battleshipCreated.error);
    const battleshipState = new Promise<Parameters<BattleshipServerEvents["room:state"]>[0]>((resolve) => {
      const receivePlayingState = (state: Parameters<BattleshipServerEvents["room:state"]>[0]) => {
        if (state.phase !== "playing") return;
        battleshipAlice.off("room:state", receivePlayingState);
        resolve(state);
      };
      battleshipAlice.on("room:state", receivePlayingState);
    });
    expect((await battleshipBob.timeout(5000).emitWithAck("room:join", {
      roomId: battleshipCreated.value.roomId,
      name: "Bob",
    })).ok).toBe(true);
    const fleet = FLEET.map((ship, row) => ({
      ...ship,
      start: { row: row * 2, col: 0 },
      orientation: "horizontal" as const,
    }));
    expect((await battleshipAlice.timeout(5000).emitWithAck("room:action", { type: "ready", ships: fleet })).ok).toBe(true);
    expect((await battleshipBob.timeout(5000).emitWithAck("room:action", { type: "ready", ships: fleet })).ok).toBe(true);
    const privateState = await battleshipState;
    expect(privateState.phase).toBe("playing");
    expect(privateState.opponent.ships).toEqual([]);

    const battleshipLobbyAlice = await connect("/battleship") as Socket<BattleshipServerEvents, BattleshipClientEvents>;
    const battleshipLobbyBob = await connect("/battleship") as Socket<BattleshipServerEvents, BattleshipClientEvents>;
    expect((await battleshipLobbyAlice.timeout(5000).emitWithAck("lobby:register", { name: "Online Alice" })).ok).toBe(true);
    const battleshipIncoming = new Promise<Parameters<BattleshipServerEvents["lobby:incoming-challenge"]>[0]>((resolve) => {
      battleshipLobbyBob.once("lobby:incoming-challenge", resolve);
    });
    expect((await battleshipLobbyBob.timeout(5000).emitWithAck("lobby:register", { name: "Online Bob" })).ok).toBe(true);
    if (!battleshipLobbyBob.id) throw new Error("The Battleship lobby connection has no player id.");
    const battleshipChallenge = await battleshipLobbyAlice.timeout(5000).emitWithAck("lobby:challenge", { targetId: battleshipLobbyBob.id });
    expect(battleshipChallenge.ok).toBe(true);
    if (!battleshipChallenge.ok) throw new Error(battleshipChallenge.error);
    expect((await battleshipIncoming).from.name).toBe("Online Alice");
    const battleshipAliceMatch = new Promise<Parameters<BattleshipServerEvents["lobby:match-found"]>[0]>((resolve) => {
      battleshipLobbyAlice.once("lobby:match-found", resolve);
    });
    const battleshipBobMatch = new Promise<Parameters<BattleshipServerEvents["lobby:match-found"]>[0]>((resolve) => {
      battleshipLobbyBob.once("lobby:match-found", resolve);
    });
    const battleshipLobbyState = new Promise<Parameters<BattleshipServerEvents["room:state"]>[0]>((resolve) => {
      battleshipLobbyAlice.once("room:state", resolve);
    });
    expect((await battleshipLobbyBob.timeout(5000).emitWithAck("lobby:respond", {
      challengeId: battleshipChallenge.value.challengeId,
      accept: true,
    })).ok).toBe(true);
    const [battleshipAliceSeat, battleshipBobSeat, battleshipMatchedState] = await Promise.all([battleshipAliceMatch, battleshipBobMatch, battleshipLobbyState]);
    expect(battleshipAliceSeat.roomId).toBe(battleshipBobSeat.roomId);
    expect(battleshipMatchedState.players.map(({ name }) => name)).toEqual(["Online Alice", "Online Bob"]);
    const onlineFleet = FLEET.map((ship, row) => ({
      ...ship,
      start: { row: row * 2, col: 0 },
      orientation: "horizontal" as const,
    }));
    expect((await battleshipLobbyAlice.timeout(5000).emitWithAck("room:action", { type: "ready", ships: onlineFleet })).ok).toBe(true);
    expect((await battleshipLobbyBob.timeout(5000).emitWithAck("room:action", { type: "ready", ships: onlineFleet })).ok).toBe(true);
  } finally {
    clients.forEach((client) => client.disconnect());
    await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  }
}, 20_000);
