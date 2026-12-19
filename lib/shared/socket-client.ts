import { io, type Socket } from "socket.io-client";

export async function startGameSocket(namespace: string): Promise<Socket> {
  const response = await fetch("/api/socket", { cache: "no-store" });
  if (!response.ok) throw new Error(`Could not start multiplayer (${response.status}).`);
  return io(namespace, { autoConnect: false });
}

export function closeGameSocket(socket: { disconnect: () => void } | null) {
  socket?.disconnect();
}
