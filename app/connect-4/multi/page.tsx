"use client";

import { useEffect, useRef, useState } from "react";
import type { Socket } from "socket.io-client";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCopy } from "@fortawesome/free-solid-svg-icons";
import Button from "../../../components/shared/Button/Button";
import Dialog from "../../../components/shared/Dialog/Dialog";
import ColorPicker from "../../../components/shared/ColorPicker/ColorPicker";
import GamePanel from "../../../components/connect-4/GamePanel/GamePanel";
import Disc from "../../../components/connect-4/Disc/Disc";
import PageCard from "../../../components/shared/PageCard/PageCard";
import OnlinePlayers from "../../../components/shared/OnlinePlayers/OnlinePlayers";
import { closeGameSocket, startGameSocket } from "../../../lib/shared/socket-client";
import { usePlayerLobby, type LobbySocket } from "../../../lib/shared/use-player-lobby";
import type { Player } from "../../../lib/connect-4/connect4";
import type { ClientEvents, Result, RoomState, Seat, ServerEvents } from "../../../lib/connect-4/socket-events";
import styles from "./page.module.css";

type GameSocket = Socket<ServerEvents, ClientEvents>;
const STORAGE_KEY = "connect4-seat";

export default function MultiplayerPage() {
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [onlineMode, setOnlineMode] = useState(false);
  const [roomColor, setRoomColor] = useState<Player>(1);
  const [seat, setSeat] = useState<Seat | null>(null);
  const seatRef = useRef<Seat | null>(null);
  const [room, setRoom] = useState<RoomState | null>(null);
  const [socket, setSocket] = useState<GameSocket | null>(null);
  const [connected, setConnected] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const lobby = usePlayerLobby(socket as unknown as LobbySocket | null);
  const disableLobby = lobby.disable;

  useEffect(() => {
    let active = true;
    let connection: GameSocket | null = null;
    try {
      const saved = sessionStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed: unknown = JSON.parse(saved);
        if (typeof parsed === "object" && parsed !== null && "roomId" in parsed && typeof parsed.roomId === "string" && "player" in parsed && (parsed.player === 1 || parsed.player === 2) && "token" in parsed && typeof parsed.token === "string") {
          seatRef.current = { roomId: parsed.roomId, player: parsed.player, token: parsed.token };
          setSeat(seatRef.current);
        } else {
          sessionStorage.removeItem(STORAGE_KEY);
          setError("Saved room details were invalid. Please join a room again.");
        }
      }
    } catch {
      sessionStorage.removeItem(STORAGE_KEY);
      setError("Saved room details could not be read. Please join a room again.");
    }
    startGameSocket("/connect-4").then((socket) => {
      connection = socket as GameSocket;
      if (!active) {
        closeGameSocket(connection);
        return;
      }
      setCode((current) => current || new URLSearchParams(window.location.search).get("room")?.toUpperCase() || "");
      setSocket(connection);
      connection.on("connect", () => {
        setConnected(true);
        if (seatRef.current) {
          setPending(true);
          connection?.timeout(10000).emit("room:resume", seatRef.current, (timeout, result) => {
            setPending(false);
            if (timeout) { setError("Reconnecting to your room timed out. Reload to try again."); return; }
            if (!result.ok) {
              sessionStorage.removeItem(STORAGE_KEY);
              seatRef.current = null;
              setSeat(null);
              setRoom(null);
              setError(result.error);
            } else setError("");
          });
        }
      });
      connection.on("disconnect", () => { setConnected(false); setPending(false); });
      connection.on("room:state", (state) => setRoom(state));
      connection.on("lobby:match-found", (matchSeat) => {
        disableLobby();
        setOnlineMode(false);
        sessionStorage.setItem(STORAGE_KEY, JSON.stringify(matchSeat));
        seatRef.current = matchSeat;
        setSeat(matchSeat);
        window.history.replaceState(null, "", `/connect-4/multi?room=${matchSeat.roomId}`);
      });
      connection.on("connect_error", () => setError("Could not connect to the game server. Retrying..."));
      connection.connect();
    }).catch((cause: unknown) => { if (active) setError(cause instanceof Error ? cause.message : "Could not connect to the game server."); });
    return () => { active = false; closeGameSocket(connection); };
  }, [disableLobby]);

  async function findOnlinePlayers() {
    if (!name.trim()) {
      setError("Enter your name first.");
      return;
    }
    if (await lobby.register(name.trim())) setOnlineMode(true);
  }

  function joinRoom(create: boolean) {
    if (!socket || !connected || pending) return;
    setPending(true);
    setError("");
    const callback = (timeout: Error | null, result: Result<Seat>) => {
      setPending(false);
      if (timeout) { setError("The request timed out. Reload before trying again."); return; }
      if (!result.ok) { setError(result.error); return; }
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(result.value));
      seatRef.current = result.value;
      setSeat(result.value);
    };
    if (create) socket.timeout(10000).emit("room:create", { name, color: roomColor }, callback);
    else socket.timeout(10000).emit("room:join", { name, roomId: code }, callback);
  }

  function move(column: number) {
    if (!socket || !connected || pending) return;
    setPending(true);
    socket.timeout(10000).emit("room:move", column, (timeout, result) => {
      setPending(false);
      if (timeout) setError("Move timed out. Check your connection.");
      else if (!result.ok) setError(result.error);
      else setError("");
    });
  }

  function rematch() {
    if (!socket || !connected || pending) return;
    setPending(true);
    socket.timeout(10000).emit("room:rematch", (timeout, result) => {
      setPending(false);
      if (timeout) setError("Rematch request timed out. Check your connection.");
      else if (!result.ok) setError(result.error);
      else setError("");
    });
  }

  function respondRematch(accept: boolean) {
    if (!socket || !connected) return;
    setPending(true);
    socket.timeout(10000).emit("room:rematch-response", accept, (timeout, result) => {
      setPending(false);
      if (timeout) setError("Your answer timed out. Check your connection.");
      else if (!result.ok) setError(result.error);
      else setError("");
    });
  }

  async function copyInvite() {
    if (!seat) return;
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/connect-4/multi?room=${encodeURIComponent(seat.roomId)}`);
      setCopied(true);
    } catch { setError("Could not copy the invite link. Share the room code instead."); }
  }

  function leaveRoom() {
    sessionStorage.removeItem(STORAGE_KEY);
    seatRef.current = null;
    setSeat(null);
    setRoom(null);
    setError("");
    socket?.disconnect().connect();
  }

  if (seat && room && room.roomId === seat.roomId) {
    const { game, players } = room;
    const opponent = players[seat.player === 1 ? 1 : 0];
    const finished = !!game.winner || game.draw;
    const ready = connected && !!players[0]?.connected && !!players[1]?.connected;
    const status = !connected ? "Reconnecting to the server..."
      : !opponent ? "Waiting for a friend to join..."
        : !opponent.connected ? "Your friend disconnected. Waiting for them to return..."
          : game.winner ? (game.winner === seat.player ? "You connected four!" : `${opponent.name} connected four.`)
            : game.draw ? "It's a draw!"
              : game.turn === seat.player ? "Your turn. Drop a disc." : `${opponent.name}'s turn.`;
    const incoming = finished && room.rematch.from !== null && room.rematch.from !== seat.player;
    const requested = finished && room.rematch.from === seat.player;
    const declined = finished && room.rematch.declined;
    return (
      <>
      <GamePanel
        eyebrow={`ROOM ${seat.roomId}`}
        title={<>Play a <em>friend.</em></>}
        status={status}
        game={game}
        names={[players[0]?.name ?? "Waiting...", players[1]?.name ?? "Waiting..."]}
        you={seat.player}
        disabled={!ready || pending || game.turn !== seat.player}
        confirmLeave
        headerActions={<Button onClick={copyInvite}><FontAwesomeIcon icon={faCopy} aria-hidden="true" /> <span className={styles.copyLabel}>{copied ? "Copied!" : "Copy invite"}</span></Button>}
        onMove={move}
        onLeave={leaveRoom}
      >
        {finished && (
          <>
            {incoming && <p className={styles.notice} role="status">{opponent?.name ?? "Your friend"} wants a rematch.</p>}
            {declined && <p className={styles.notice} role="status">{opponent?.name ?? "Your friend"} declined the rematch.</p>}
            <Button variant="primary" disabled={!ready || pending || requested || incoming} onClick={rematch}>{requested ? "Waiting for your friend to answer..." : "Request rematch"}</Button>
          </>
        )}
        {error && <p className={styles.error} role="alert">{error}</p>}
      </GamePanel>
      <Dialog
        open={incoming}
        title="Rematch?"
        description={`${opponent?.name ?? "Your friend"} would like to play again. Same colors, new board.`}
        onClose={() => { if (incoming) respondRematch(false); }}
        actions={
          <>
            <button type="button" disabled={pending} onClick={() => respondRematch(false)}>Decline</button>
            <button type="button" data-variant="primary" disabled={pending} onClick={() => respondRematch(true)}>Accept</button>
          </>
        }
      />
      </>
    );
  }

  return (
    <PageCard eyebrow="BETTER TOGETHER" title={<>Make it a<br /><em>friendly</em> match.</>} intro="Create a private room and send the code to your opponent, or join a game with their code.">
      {seat ? <p className={styles.connection}>Reconnecting to room {seat.roomId}...</p> : (
        <>
          <label className={styles.label} htmlFor="name">YOUR NAME</label>
          <input id="name" className={styles.input} maxLength={20} autoComplete="nickname" value={name} onChange={(event) => setName(event.target.value)} placeholder="e.g. Alex" />
          <ColorPicker label="YOUR COLOR WHEN CREATING A ROOM" value={roomColor} onChange={setRoomColor} options={[
            { value: 1, name: "Red", hint: "You move first", icon: <Disc color={1} /> },
            { value: 2, name: "Yellow", hint: "You move second", icon: <Disc color={2} /> },
          ]} />
          <p className={styles.hint}>A friend who joins will automatically play the other color.</p>
          <Button variant="primary" disabled={!connected || pending} onClick={() => joinRoom(true)}>Create a room</Button>
          <div className={styles.divider}>OR JOIN WITH A CODE</div>
          <div className={styles.joinRow}>
            <input className={styles.input} aria-label="Room code" maxLength={6} value={code} onChange={(event) => setCode(event.target.value.toUpperCase())} placeholder="ROOM CODE" />
            <Button disabled={!connected || pending} onClick={() => joinRoom(false)}>Join</Button>
          </div>
          <div className={styles.divider}>OR PLAY SOMEONE ONLINE</div>
          <Button disabled={!connected || pending || !name.trim() || lobby.busy} onClick={() => void findOnlinePlayers()}>
            {lobby.busy ? "Joining lobby…" : "Find an online player"}
          </Button>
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
        </>
      )}
      <p className={styles.connection} aria-live="polite">{connected ? "● Server connected" : "○ Connecting to game server"}</p>
      {error && <p className={styles.error} role="alert">{error}</p>}
    </PageCard>
  );
}
