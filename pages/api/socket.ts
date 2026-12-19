import type { NextApiRequest, NextApiResponse } from "next";
import type { Server as HttpServer } from "node:http";
import type { Socket as NetSocket } from "node:net";
import { Server, type Namespace } from "socket.io";
import { registerBattleshipSockets } from "../../lib/battleship/socket-server";
import type { ClientEvents as BattleshipClientEvents, ServerEvents as BattleshipServerEvents } from "../../lib/battleship/socket-events";
import { registerConnect4Sockets } from "../../lib/connect-4/socket-server";
import type { ClientEvents as Connect4ClientEvents, ServerEvents as Connect4ServerEvents } from "../../lib/connect-4/socket-events";
import { registerOthelloSockets } from "../../lib/othello/socket-server";
import type { ClientEvents as OthelloClientEvents, ServerEvents as OthelloServerEvents } from "../../lib/othello/socket-events";
import { registerYahtzeeSockets } from "../../lib/yahtzee/socket-server";
import type { ClientEvents as YahtzeeClientEvents, ServerEvents as YahtzeeServerEvents } from "../../lib/yahtzee/socket-events";

type BoardgamesSocketServer = Server;
type BoardgamesHttpServer = HttpServer & { boardgamesIo?: BoardgamesSocketServer };
type BoardgamesNetSocket = NetSocket & { server: BoardgamesHttpServer };

export default function socketHandler(_request: NextApiRequest, response: NextApiResponse) {
  const socket = response.socket as BoardgamesNetSocket | null;
  if (!socket) {
    response.statusCode = 500;
    response.end("Socket server is unavailable.");
    return;
  }

  if (!socket.server.boardgamesIo) {
    const io = new Server(socket.server, { maxHttpBufferSize: 10_000 });
    registerYahtzeeSockets(io.of("/yahtzee") as Namespace<YahtzeeClientEvents, YahtzeeServerEvents, Record<string, never>>);
    registerOthelloSockets(io.of("/othello") as Namespace<OthelloClientEvents, OthelloServerEvents>);
    registerConnect4Sockets(io.of("/connect-4") as Namespace<Connect4ClientEvents, Connect4ServerEvents>);
    registerBattleshipSockets(io.of("/battleship") as Namespace<BattleshipClientEvents, BattleshipServerEvents, Record<string, never>>);
    socket.server.boardgamesIo = io;
  }

  response.setHeader("Cache-Control", "no-store");
  response.statusCode = 200;
  response.end();
}
