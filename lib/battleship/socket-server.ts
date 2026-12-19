import type { Namespace } from "socket.io";
import { RoomError, RoomStore, type Credentials } from "./multiplayer";
import type { ClientEvents, Result, ServerEvents } from "./socket-events";

type GameNamespace = Namespace<ClientEvents, ServerEvents, Record<string, never>, { credentials?: Credentials }>;

export function registerBattleshipSockets(io: GameNamespace) {
    const rooms = new RoomStore();

    function publish(id: string) {
      for (const client of io.sockets.values()) {
        const credentials = client.data.credentials;
        if (credentials?.roomId === id) {
          client.emit("room:state", rooms.state(id, credentials.player, client.id));
        }
      }
    }

    function failure<T>(error: unknown): Result<T> {
      if (error instanceof RoomError) return { ok: false, error: error.message };
      console.error("Multiplayer server error", error);
      return { ok: false, error: "The server could not complete that request." };
    }

    setInterval(() => {
      for (const id of rooms.prune()) {
        io.to(id).emit("room:expired");
        for (const client of io.sockets.values()) {
          if (client.data.credentials?.roomId === id) {
            delete client.data.credentials;
            void client.leave(id);
          }
        }
      }
    }, 60_000).unref();

    io.on("connection", (client) => {
      client.on("room:create", async (input, reply) => {
        if (typeof reply !== "function") return;
        try {
          if (client.data.credentials) throw new RoomError("You are already in a room.");
          const credentials = rooms.create(input?.name, client.id);
          client.data.credentials = credentials;
          await client.join(credentials.roomId);
          reply({ ok: true, value: credentials });
          publish(credentials.roomId);
        } catch (error) {
          reply(failure(error));
        }
      });

      client.on("room:join", async (input, reply) => {
        if (typeof reply !== "function") return;
        try {
          if (client.data.credentials) throw new RoomError("You are already in a room.");
          const credentials = rooms.join(input?.roomId, input?.name, input?.token, client.id);
          client.data.credentials = credentials;
          for (const other of io.sockets.values()) {
            if (other.id !== client.id && other.data.credentials?.token === credentials.token) other.disconnect(true);
          }
          await client.join(credentials.roomId);
          reply({ ok: true, value: credentials });
          publish(credentials.roomId);
        } catch (error) {
          reply(failure(error));
        }
      });

      client.on("room:action", (action, reply) => {
        if (typeof reply !== "function") return;
        try {
          const credentials = client.data.credentials;
          if (!credentials) throw new RoomError("Join a room first.");
          rooms.act(credentials.roomId, credentials.player, client.id, action);
          reply({ ok: true, value: null });
          publish(credentials.roomId);
        } catch (error) {
          reply(failure(error));
        }
      });

      client.on("disconnect", () => {
        const credentials = client.data.credentials;
        if (credentials && rooms.disconnect(credentials.roomId, credentials.player, client.id)) publish(credentials.roomId);
      });
    });
}
