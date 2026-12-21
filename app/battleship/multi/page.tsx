"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { Socket } from "socket.io-client";
import { faArrowLeft, faArrowRight, faCopy } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useTranslations } from "next-intl";
import AudioSettings from "../../../components/shared/AudioSettings/AudioSettings";
import BoardPanel from "../../../components/battleship/BoardPanel/BoardPanel";
import FleetSetup from "../../../components/battleship/FleetSetup/FleetSetup";
import SeaBoard from "../../../components/battleship/SeaBoard/SeaBoard";
import useGameAudio from "../../../components/battleship/hooks/useGameAudio";
import GameResult from "../../../components/shared/GameResult/GameResult";
import OnlinePlayers from "../../../components/shared/OnlinePlayers/OnlinePlayers";
import useDelayedValue from "../../../components/battleship/hooks/useDelayedValue";
import { closeGameSocket, startGameSocket } from "../../../lib/shared/socket-client";
import { usePlayerLobby, type LobbySocket } from "../../../lib/shared/use-player-lobby";
import { FLEET, isSunk, type Position, type Ship } from "../../../lib/battleship/battleship";
import type { Credentials, RoomAction, RoomState } from "../../../lib/battleship/multiplayer";
import type { ClientEvents, ServerEvents } from "../../../lib/battleship/socket-events";
import styles from "../single/page.module.css";
import multi from "./page.module.css";

type GameSocket = Socket<ServerEvents, ClientEvents>;
const tokenKey = (roomId: string) => `battleship-seat:${roomId}`;

export default function MultiplayerPage() {
  const gameText = useTranslations("battleship");
  const [name, setName] = useState("");
  const [roomId, setRoomId] = useState("");
  const [seat, setSeat] = useState<Credentials | null>(null);
  const [room, setRoom] = useState<RoomState | null>(null);
  const [ships, setShips] = useState<Ship[]>([]);
  const [setupKey, setSetupKey] = useState(0);
  const [origin, setOrigin] = useState("");
  const [connected, setConnected] = useState(false);
  const [lobbySocket, setLobbySocket] = useState<GameSocket | null>(null);
  const [onlineMode, setOnlineMode] = useState(false);
  const [sessionReady, setSessionReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const socket = useRef<GameSocket | null>(null);
  const seatRef = useRef<Credentials | null>(null);
  const roomRef = useRef<RoomState | null>(null);
  const lobby = usePlayerLobby(lobbySocket as unknown as LobbySocket | null);
  const disableLobby = lobby.disable;
  const { music, hit, bomb, preferences, startMusic, playEffect, updateMusicVolume, updateEffectsVolume, toggleMusicMute, toggleEffectsMute } = useGameAudio();

  useEffect(() => {
    let active = true;
    async function connect() {
      try {
        const connection = await startGameSocket("/battleship") as GameSocket;
        if (!active) {
          closeGameSocket(connection);
          return;
        }
        const id = new URLSearchParams(window.location.search).get("room") ?? "";
        setRoomId(id);
        setOrigin(window.location.origin);
        const token = id ? window.sessionStorage.getItem(tokenKey(id)) : null;
        if (token) seatRef.current = { roomId: id, token, player: 0 };
        socket.current = connection;
        setLobbySocket(connection);
        connection.on("room:state", (state) => {
          if (!active) return;
          const previous = roomRef.current;
          if (state.phase === "setup" && previous && previous.phase !== "setup") {
            setShips([]);
            setSetupKey((key) => key + 1);
          }
          if (previous && state.lastShot && state.lastShot.sequence !== previous.lastShot?.sequence) {
            playEffect(state.lastShot.sunk ? "bomb" : state.lastShot.hit ? "hit" : null);
          }
          roomRef.current = state;
          setRoom(state);
        });
        connection.on("room:expired", () => {
          if (!active) return;
          const previous = seatRef.current;
          if (previous) window.sessionStorage.removeItem(tokenKey(previous.roomId));
          seatRef.current = null;
          roomRef.current = null;
          setSeat(null);
          setRoom(null);
          setSessionReady(false);
          setError("This room expired. Create a new room to play again.");
        });
        connection.on("lobby:match-found", (matchSeat) => {
          disableLobby();
          setOnlineMode(false);
          window.sessionStorage.setItem(tokenKey(matchSeat.roomId), matchSeat.token);
          seatRef.current = matchSeat;
          setSeat(matchSeat);
          setRoomId(matchSeat.roomId);
          setSessionReady(true);
          window.history.replaceState(null, "", `/battleship/multi?room=${matchSeat.roomId}`);
        });
        connection.on("connect", async () => {
          if (!active) return;
          setConnected(true);
          const previous = seatRef.current;
          if (!previous) return;
          setSessionReady(false);
          try {
            const result = await connection.timeout(10000).emitWithAck("room:join", { roomId: previous.roomId, token: previous.token });
            if (!active) return;
            if (!result.ok) {
              window.sessionStorage.removeItem(tokenKey(previous.roomId));
              seatRef.current = null;
              roomRef.current = null;
              setSeat(null);
              setRoom(null);
              setError(result.error);
              return;
            }
            seatRef.current = result.value;
            setSeat(result.value);
            setSessionReady(true);
            setError("");
          } catch {
            if (active) setError("Could not rejoin the room. Check your connection and refresh.");
          }
        });
        connection.on("disconnect", () => {
          if (active) { setConnected(false); setSessionReady(false); }
        });
        connection.on("connect_error", () => {
          if (active) setError("Could not connect to the multiplayer server.");
        });
        connection.connect();
      } catch (reason) {
        if (active) setError(reason instanceof Error ? reason.message : "Could not start multiplayer.");
      }
    }
    void connect();
    return () => { active = false; closeGameSocket(socket.current); socket.current = null; };
  }, [disableLobby, playEffect]);

  async function findOnlinePlayers() {
    if (!name.trim()) {
      setError("Enter your name first.");
      return;
    }
    if (await lobby.register(name.trim())) setOnlineMode(true);
  }

  async function enterRoom(join: boolean) {
    const connection = socket.current;
    if (!connection?.connected) { setError("Connect to the server before joining a room."); return; }
    setBusy(true);
    setError("");
    try {
      const result = join
        ? await connection.timeout(10000).emitWithAck("room:join", { roomId: roomId.trim(), name })
        : await connection.timeout(10000).emitWithAck("room:create", { name });
      if (!result.ok) { setError(result.error); return; }
      const credentials = result.value;
      window.sessionStorage.setItem(tokenKey(credentials.roomId), credentials.token);
      seatRef.current = credentials;
      setSeat(credentials);
      setRoomId(credentials.roomId);
      setSessionReady(true);
      window.history.replaceState(null, "", `/battleship/multi?room=${credentials.roomId}`);
    } catch {
      setError("Could not enter the room. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  async function act(action: RoomAction) {
    const connection = socket.current;
    if (!connection?.connected || !sessionReady) { setError("Reconnect before playing."); return; }
    setBusy(true);
    setError("");
    try {
      const result = await connection.timeout(10000).emitWithAck("room:action", action);
      if (!result.ok) setError(result.error);
    } catch {
      setError("The action could not be confirmed. Check the game state before retrying.");
    } finally {
      setBusy(false);
    }
  }

  async function copyInvite() {
    try {
      await navigator.clipboard.writeText(`${origin}/battleship/multi?room=${roomId}`);
      setCopied(true);
    } catch {
      setError("Could not copy the invite. Select and copy the link instead.");
    }
  }

  const ownPlayer = seat && room ? room.players[seat.player] : null;
  const opponent = seat && room ? room.players[seat.player === 0 ? 1 : 0] : null;
  const bothConnected = room?.players.length === 2 && room.players.every((player) => player.connected);
  const canPlay = Boolean(connected && sessionReady && bothConnected && !busy);
  const setup = room?.phase === "setup";
  const canPlace = setup && ownPlayer && !ownPlayer.ready;
  const status = !connected ? "Connecting to the multiplayer server…"
    : seat && !sessionReady ? "Reconnecting to your room…"
      : !opponent ? "Share the invite and wait for your opponent."
        : !bothConnected ? "Your opponent disconnected. Waiting for them to reconnect…"
          : room?.phase === "setup" ? ownPlayer?.ready ? "Fleet ready. Waiting for your opponent." : "Place your fleet and confirm when ready."
            : room?.phase === "finished" ? room.winner === seat?.player ? "Victory! You sank the enemy fleet." : "Your fleet was sunk. Better luck next time."
              : room?.turn === seat?.player ? "Your turn. Choose a square on the enemy board." : "Your opponent is choosing a target…";

  const ownTurnView = room?.phase === "finished" ? room.winner !== seat?.player : room?.turn !== seat?.player;
  const view = useDelayedValue(ownTurnView ? "own" : "enemy", 1100);

  return (
    <main className={styles.page} onClick={startMusic}>
      <audio ref={music} src="/audio/battleship/music.mp3" loop preload="metadata" aria-hidden="true" />
      <audio ref={hit} src="/audio/battleship/hit.mp3" preload="auto" aria-hidden="true" />
      <audio ref={bomb} src="/audio/battleship/bomb.mp3" preload="auto" aria-hidden="true" />
      <div className={styles.shell}>
        <header className={styles.header}>
          <Link className={styles.back} href="/"><FontAwesomeIcon icon={faArrowLeft} aria-hidden="true" /> Back to Battleship</Link>
          <div className={styles.headerActions}>
            <AudioSettings gameName={gameText("name")} gameCaption={gameText("caption")} logoSrc="/images/battleship/logo.svg"
              musicVolume={preferences.musicVolume} effectsVolume={preferences.effectsVolume}
              onMusicVolumeChange={updateMusicVolume} onEffectsVolumeChange={updateEffectsVolume}
              onToggleMusicMute={toggleMusicMute} onToggleEffectsMute={toggleEffectsMute} />
          </div>
        </header>
        {!seat || !room ? <section className={multi.lobby}>
          <p className={styles.eyebrow}>BETTER TOGETHER</p>
          <h1>Challenge a <em>friend.</em></h1>
          <p>Create a private room and share its invite, or join with a room code.</p>
          <label htmlFor="player-name">YOUR NAME</label>
          <input id="player-name" value={name} onChange={(event) => setName(event.target.value)} maxLength={20} autoComplete="nickname" placeholder="Enter your name" />
          <label htmlFor="room-code">ROOM CODE <span>(leave empty to create)</span></label>
          <input id="room-code" value={roomId} onChange={(event) => setRoomId(event.target.value.trim())} maxLength={32} placeholder="Paste a room code" />
          <div className={styles.controls}>
            <button type="button" className={styles.primary} disabled={!connected || busy || !name.trim()} onClick={() => void enterRoom(Boolean(roomId))}>
              {roomId ? "Join room" : "Create room"} <FontAwesomeIcon icon={faArrowRight} aria-hidden="true" />
            </button>
            {roomId && <button type="button" className={styles.secondary} disabled={!connected || busy || !name.trim()} onClick={() => void enterRoom(false)}>Create a new room</button>}
          </div>
          <div className={multi.divider}>OR PLAY SOMEONE ONLINE</div>
          <button className={styles.primary} type="button" disabled={!connected || busy || !name.trim() || lobby.busy} onClick={() => void findOnlinePlayers()}>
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
          <p className={styles.status} aria-live="polite">{seat && !room ? "Joining your room…" : !connected ? "Connecting to the multiplayer server…" : ""}</p>
          {error && <p className={styles.error} role="alert">{error}</p>}
        </section> : <>
          <div className={styles.heading}>
            <div><p className={styles.eyebrow}>ONLINE BATTLE</p><h1>{setup ? <>Ready your <em>fleet.</em></> : <>Make your <em>move.</em></>}</h1></div>
          </div>
          <div className={multi.roomBar}>
            <div><strong>{ownPlayer?.name} (you)</strong> <span>vs</span> <strong>{opponent?.name ?? "Waiting for player"}</strong></div>
            <div className={multi.invite}><label htmlFor="invite-link">INVITE LINK</label><div><input id="invite-link" readOnly value={`${origin}/battleship/multi?room=${room.id}`} onFocus={(event) => event.currentTarget.select()} /><button className={styles.secondary} type="button" onClick={() => void copyInvite()}><FontAwesomeIcon icon={faCopy} aria-hidden="true" /> {copied ? "Copied" : "Copy"}</button></div></div>
          </div>
          {!setup && <p className={styles.status} aria-live="polite">{status}</p>}
          {error && <p className={styles.error} role="alert">{error}</p>}
          {canPlace ? <FleetSetup key={setupKey} ships={ships} onChange={setShips}
            onReset={() => { setShips([]); setSetupKey((key) => key + 1); }}
            onReady={() => void act({ type: "ready", ships })} readyLabel="Confirm fleet" readyDisabled={!connected || !sessionReady || busy} /> : <>
            <div className={styles.stage}>
              <div className={styles.boards} data-view={setup ? undefined : view}>
                {!setup && <BoardPanel eyebrow="YOUR TARGET" title="Enemy waters" status={`${FLEET.length - room.opponent.ships.length} ships left`}>
                  <SeaBoard board={room.opponent} reveal={false} highlightSunk
                    disabled={!canPlay || room.phase !== "playing" || room.turn !== seat.player}
                    onSelect={(position: Position) => void act({ type: "shot", position })} label="Enemy waters" />
                </BoardPanel>}
                <BoardPanel eyebrow={setup ? "FLEET READY" : "DEFEND YOUR FLEET"} title="Your waters"
                  status={`${room.own.ships.filter((ship) => !isSunk(ship, room.own.shots)).length} ships left`}>
                  <SeaBoard board={room.own} reveal disabled label="Your waters" />
                </BoardPanel>
              </div>
              {room.phase === "finished" && <GameResult outcome={room.winner === seat.player ? "win" : "lose"} />}
            </div>
            {room.phase === "finished" && <aside className={styles.sidebar}>
              <button className={styles.primary} type="button" disabled={!canPlay || room.rematch[seat.player]} onClick={() => void act({ type: "rematch" })}>
                {room.rematch[seat.player] ? "Waiting for rematch" : room.rematch[seat.player === 0 ? 1 : 0] ? "Accept rematch" : "Request rematch"}
              </button>
            </aside>}
          </>}
        </>}
      </div>
    </main>
  );
}
