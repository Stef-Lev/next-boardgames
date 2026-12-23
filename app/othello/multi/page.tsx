"use client";

import { useEffect, useMemo, useState } from "react";
import type { Socket } from "socket.io-client";
import ColorPicker from "../../../components/shared/ColorPicker/ColorPicker";
import GamePanel from "../../../components/othello/GamePanel/GamePanel";
import OnlinePlayers from "../../../components/shared/OnlinePlayers/OnlinePlayers";
import MultiplayerSetup from "../../../components/shared/MultiplayerSetup/MultiplayerSetup";
import { closeGameSocket, startGameSocket } from "../../../lib/shared/socket-client";
import { usePlayerLobby, type LobbySocket } from "../../../lib/shared/use-player-lobby";
import { createBoard, legalMoves, type Board, type Player, type Position } from "../../../lib/othello/othello";
import type { ClientEvents, Result, RoomState, ServerEvents } from "../../../lib/othello/socket-events";
import gameStyles from "../single/page.module.css";

type GameSocket = Socket<ServerEvents, ClientEvents>;
type Seat = { roomId: string; player: Player };

export default function MultiplayerPage() {
  const [name, setName] = useState("");
  const [roomCode, setRoomCode] = useState("");
  const [roomColor, setRoomColor] = useState<Player>(1);
  const [seat, setSeat] = useState<Seat | null>(null);
  const [room, setRoom] = useState<RoomState | null>(null);
  const [socket, setSocket] = useState<GameSocket | null>(null);
  const [connected, setConnected] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const lobby = usePlayerLobby(socket as unknown as LobbySocket | null);
  const disableLobby = lobby.disable;

  useEffect(() => {
    let active = true;
    let connection: GameSocket | null = null;
    startGameSocket("/othello")
      .then((socket) => {
        connection = socket as GameSocket;
        if (!active) {
          closeGameSocket(connection);
          return;
        }
        setSocket(connection);
        setRoomCode(new URLSearchParams(window.location.search).get("room")?.toUpperCase() ?? "");
        connection.on("connect", () => setConnected(true));
        connection.on("disconnect", () => setConnected(false));
        connection.on("room:state", (state) => setRoom(state));
        connection.on("lobby:match-found", (matchSeat) => {
          disableLobby();
          setSeat(matchSeat);
          setRoomCode(matchSeat.roomId);
          window.history.replaceState(null, "", `/othello/multi?room=${matchSeat.roomId}`);
        });
        connection.on("connect_error", () => setError("Could not connect to the game server. Please try again."));
        connection.connect();
      })
      .catch((cause: unknown) => setError(cause instanceof Error ? cause.message : "Could not connect to the game server."));
    return () => {
      active = false;
      closeGameSocket(connection);
    };
  }, [disableLobby]);

  async function findOnlinePlayers() {
    if (!name.trim()) {
      setError("Enter your name first.");
      return;
    }
    return lobby.register(name.trim(), roomColor);
  }

  const board: Board = room?.board ?? createBoard();
  const turn = room?.turn ?? null;
  const moves = useMemo(() => room && turn ? legalMoves(room.board, turn) : [], [room, turn]);
  const myPlayer = seat?.player;
  const opponent = seat && room ? room.players[seat.player === 1 ? 1 : 0] : null;
  const status = !connected
    ? "Connecting to the game server…"
    : !seat ? "Create a room or join a friend’s room."
      : !room ? "Waiting for room details…"
        : !opponent?.connected ? "Waiting for a friend to join…"
          : turn === null ? "The game is over."
            : turn === myPlayer ? "Your turn — make a move." : `${opponent?.name ?? "Your opponent"} is thinking…`;

  function sendRoomAction(
    event: "room:create" | "room:join",
    input: { name: string; color: Player } | { name: string; roomId: string },
  ) {
    if (!socket || !connected || pending) {
      setError("The game server is not connected yet.");
      return;
    }
    if (!name.trim()) {
      setError("Enter your name first.");
      return;
    }
    setError("");
    setPending(true);
    const callback = (timeout: Error | null, result: Result<Seat>) => {
      setPending(false);
      if (timeout) { setError("The room request timed out. Check your connection before trying again."); return; }
      if (result.ok) setSeat(result.value);
      else setError(result.error);
    };
    if (event === "room:create" && "color" in input) {
      socket.timeout(10000).emit("room:create", { name: input.name, color: input.color }, callback);
    } else if (event === "room:join" && "roomId" in input) {
      socket.timeout(10000).emit("room:join", { name: input.name, roomId: input.roomId }, callback);
    }
  }

  function makeMove(position: Position) {
    if (!socket || !seat || !room || turn !== seat.player) return;
    setError("");
    socket.emit("room:move", position, (result) => {
      if (!result.ok) setError(result.error);
    });
  }

  if (seat && room) {
    return (
      <GamePanel
        board={board}
        turn={turn}
        moves={moves}
        blackName={room.players[0].name}
        whiteName={room.players[1].name}
        playerColor={seat.player}
        status={status}
        busy={!connected || !opponent?.connected || turn !== myPlayer}
        inviteCode={seat.roomId}
        onMove={makeMove}
      />
    );
  }

  return (
    <MultiplayerSetup name={name} onNameChange={setName} code={roomCode} onCodeChange={(value) => setRoomCode(value.toUpperCase())} codeLength={6}
      connected={connected} busy={pending || lobby.busy || !!seat} status={seat ? `Joining room ${seat.roomId}...` : undefined} error={error} onlineError={lobby.error}
      onCreate={() => sendRoomAction("room:create", { name, color: roomColor })}
      onJoin={() => sendRoomAction("room:join", { name, roomId: roomCode })}
      onFindPlayers={async () => (await findOnlinePlayers()) === true} onLeaveOnline={lobby.leave}
      canLeaveOnline={!lobby.busy && !lobby.incomingChallenge && !lobby.outgoingChallengeId}
      colorPicker={<ColorPicker label="YOUR COLOR" value={roomColor} onChange={setRoomColor} options={[
          { value: 1, name: "Black", hint: "You move first", icon: <span className={`${gameStyles.disc} ${gameStyles.black}`} /> },
          { value: 2, name: "White", hint: "You move second", icon: <span className={`${gameStyles.disc} ${gameStyles.white}`} /> },
        ]} />}
      onlinePlayers={<OnlinePlayers
          players={lobby.players}
          incomingChallenge={lobby.incomingChallenge}
          outgoingChallengeId={lobby.outgoingChallengeId}
          busyPlayerId={lobby.busyPlayerId}
          busy={lobby.busy}
          error={lobby.error}
          onChallenge={(id) => void lobby.challenge(id)}
          onRespond={(accept) => void lobby.respond(accept)}
          onCancel={() => void lobby.cancel()}
        />}
    />
  );
}
