"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import type { Socket } from "socket.io-client";
import ColorPicker from "../../../components/shared/ColorPicker/ColorPicker";
import GamePanel from "../../../components/othello/GamePanel/GamePanel";
import OnlinePlayers from "../../../components/shared/OnlinePlayers/OnlinePlayers";
import { closeGameSocket, startGameSocket } from "../../../lib/shared/socket-client";
import { usePlayerLobby, type LobbySocket } from "../../../lib/shared/use-player-lobby";
import { createBoard, legalMoves, type Board, type Player, type Position } from "../../../lib/othello/othello";
import type { ClientEvents, Result, RoomState, ServerEvents } from "../../../lib/othello/socket-events";
import gameStyles from "../single/page.module.css";
import styles from "./page.module.css";

type GameSocket = Socket<ServerEvents, ClientEvents>;
type Seat = { roomId: string; player: Player };

export default function MultiplayerPage() {
  const [name, setName] = useState("");
  const [roomCode, setRoomCode] = useState("");
  const [onlineMode, setOnlineMode] = useState(false);
  const [roomColor, setRoomColor] = useState<Player>(1);
  const [seat, setSeat] = useState<Seat | null>(null);
  const [room, setRoom] = useState<RoomState | null>(null);
  const [socket, setSocket] = useState<GameSocket | null>(null);
  const [connected, setConnected] = useState(false);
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
        connection.on("connect", () => setConnected(true));
        connection.on("disconnect", () => setConnected(false));
        connection.on("room:state", (state) => setRoom(state));
        connection.on("lobby:match-found", (matchSeat) => {
          disableLobby();
          setOnlineMode(false);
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
    if (await lobby.register(name.trim())) setOnlineMode(true);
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
    if (!socket || !connected) {
      setError("The game server is not connected yet.");
      return;
    }
    if (!name.trim()) {
      setError("Enter your name first.");
      return;
    }
    setError("");
    const callback = (result: Result<Seat>) => {
      if (result.ok) setSeat(result.value);
      else setError(result.error);
    };
    if (event === "room:create" && "color" in input) {
      socket.emit("room:create", { name: input.name, color: input.color }, callback);
    } else if (event === "room:join" && "roomId" in input) {
      socket.emit("room:join", { name: input.name, roomId: input.roomId }, callback);
    }
  }

  function makeMove(position: Position) {
    if (!socket || !seat || !room || turn !== seat.player) return;
    setError("");
    socket.emit("room:move", position, (result) => {
      if (!result.ok) setError(result.error);
    });
  }

  function beginNewRoom() {
    setSeat(null);
    setRoom(null);
    setError("");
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
        busy={!connected || turn !== myPlayer}
        inviteCode={seat.roomId}
        onMove={makeMove}
      />
    );
  }

  return (
    <main className={styles.page}>
      <section className={styles.card}>
        <Link className={styles.back} href="/">← Back to Othello</Link>
        <p className={styles.eyebrow}>BETTER TOGETHER</p>
        <h1>Make it a<br /><em>friendly</em> match.</h1>
        <p className={styles.intro}>Create a private room and send the code to your opponent, or join a game already in progress.</p>
        <label className={styles.label} htmlFor="player-name">YOUR NAME</label>
        <input id="player-name" className={styles.input} maxLength={20} autoComplete="nickname" value={name} onChange={(event) => setName(event.target.value)} placeholder="e.g. Alex" />
        <ColorPicker label="YOUR COLOR WHEN CREATING A ROOM" value={roomColor} onChange={setRoomColor} options={[
          { value: 1, name: "Black", hint: "You move first", icon: <span className={`${gameStyles.disc} ${gameStyles.black}`} /> },
          { value: 2, name: "White", hint: "You move second", icon: <span className={`${gameStyles.disc} ${gameStyles.white}`} /> },
        ]} />
        <p className={styles.colorHint}>A friend who joins will automatically play the other color.</p>
        <button className={styles.primaryButton} type="button" disabled={!connected} onClick={() => sendRoomAction("room:create", { name, color: roomColor })}>
          Create a room <span aria-hidden="true">↗</span>
        </button>
        <div className={styles.divider}><span>OR JOIN WITH A CODE</span></div>
        <div className={styles.joinRow}>
          <input className={styles.input} aria-label="Room code" maxLength={6} value={roomCode} onChange={(event) => setRoomCode(event.target.value.toUpperCase())} placeholder="ROOM CODE" />
          <button className={styles.joinButton} type="button" disabled={!connected} onClick={() => sendRoomAction("room:join", { name, roomId: roomCode })}>Join</button>
        </div>
        <div className={styles.divider}><span>OR PLAY SOMEONE ONLINE</span></div>
        <button className={styles.primaryButton} type="button" disabled={!connected || !name.trim() || lobby.busy} onClick={() => void findOnlinePlayers()}>
          {lobby.busy ? "Joining lobby…" : "Find an online player"}
        </button>
        {onlineMode && <OnlinePlayers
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
        {!onlineMode && lobby.error && <p className={styles.error} role="alert">{lobby.error}</p>}
        <p className={styles.connection} aria-live="polite">{connected ? "● Server connected" : "○ Connecting to game server"}</p>
        {error && <p className={styles.error} role="alert">{error}</p>}
      </section>
      {seat && !room && <div className={styles.waiting}><span className={styles.eyebrow}>ROOM {seat.roomId}</span><p>Waiting for your opponent to connect…</p><button className={styles.joinButton} onClick={beginNewRoom} type="button">Cancel</button></div>}
    </main>
  );
}
