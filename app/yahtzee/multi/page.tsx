"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import type { Socket } from "socket.io-client";
import { faArrowLeft, faUser } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import Dialog from "../../../components/shared/Dialog/Dialog";
import GameBoard from "../../../components/yahtzee/GameBoard/GameBoard";
import MultiplayerScoreTable from "../../../components/yahtzee/MultiplayerScoreTable/MultiplayerScoreTable";
import RematchDialog from "../../../components/shared/RematchDialog/RematchDialog";
import Stepper from "../../../components/yahtzee/Stepper/Stepper";
import { closeGameSocket, startGameSocket } from "../../../lib/shared/socket-client";
import type { Credentials, LobbyPlayer, RoomAction, RoomState } from "../../../lib/yahtzee/multiplayer";
import type { ClientEvents, ServerEvents } from "../../../lib/yahtzee/socket-events";
import { scoreOptions, totals } from "../../../lib/yahtzee/yahtzee";
import styles from "./page.module.css";

type GameSocket = Socket<ServerEvents, ClientEvents>;
type LobbyStage = "profile" | "choices" | "online";
const multiplayerSteps = [
  { id: "profile", label: "Profile" },
  { id: "choices", label: "Play" },
  { id: "online", label: "Players" },
] as const;

export default function Multiplayer() {
  const router = useRouter();
  const socket = useRef<GameSocket | null>(null);
  const roomIdRef = useRef<string | null>(null);
  const tokenRef = useRef<string | null>(null);
  const outgoingChallengeRef = useRef<string | null>(null);
  const incomingChallengeRef = useRef<{ challengeId: string; from: { name: string } } | null>(null);
  const profileRef = useRef<{ name: string } | null>(null);
  const onlineModeRef = useRef(false);
  const [roomId, setRoomId] = useState<string | null>(null);
  const [origin, setOrigin] = useState("");
  const [name, setName] = useState("");
  const [stage, setStage] = useState<LobbyStage>("profile");
  const [availablePlayers, setAvailablePlayers] = useState<LobbyPlayer[]>([]);
  const [incomingChallenge, setIncomingChallenge] = useState<{ challengeId: string; from: { name: string } } | null>(null);
  const [outgoingChallengeId, setOutgoingChallengeId] = useState<string | null>(null);
  const [busyPlayerId, setBusyPlayerId] = useState<string | null>(null);
  const [connected, setConnected] = useState(false);
  const [connecting, setConnecting] = useState(true);
  const [sessionReady, setSessionReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [credentials, setCredentials] = useState<Credentials | null>(null);
  const [room, setRoom] = useState<RoomState | null>(null);
  const [confirmLeave, setConfirmLeave] = useState(false);

  useEffect(() => {
    let active = true;
    const id = new URLSearchParams(window.location.search).get("room");
    roomIdRef.current = id;
    tokenRef.current = id ? sessionStorage.getItem(`yahtzee-seat:${id}`) : null;

    async function initialize() {
      try {
        const connection = await startGameSocket("/yahtzee") as GameSocket;
        if (!active) {
          closeGameSocket(connection);
          return;
        }
        setRoomId(id);
        setOrigin(window.location.origin);
        socket.current = connection;
        connection.on("room:state", (state) => {
          setRoom(state);
          setSessionReady(true);
        });
        connection.on("lobby:players", (players) => {
          setAvailablePlayers(players.filter((player) => player.id !== connection.id));
        });
        connection.on("lobby:incoming-challenge", (challenge) => {
          incomingChallengeRef.current = challenge;
          setIncomingChallenge(challenge);
        });
        connection.on("lobby:challenge-result", (result) => {
          if (result.challengeId === incomingChallengeRef.current?.challengeId) {
            incomingChallengeRef.current = null;
            setIncomingChallenge(null);
          }
          if (result.challengeId === outgoingChallengeRef.current) {
            outgoingChallengeRef.current = null;
            setOutgoingChallengeId(null);
            if (result.status !== "cancelled") {
              setError(result.status === "declined"
                ? "That player declined the request."
                : "That player is no longer available.");
            }
          }
        });
        connection.on("lobby:match-found", (seat) => {
          roomIdRef.current = seat.roomId;
          tokenRef.current = seat.token;
          sessionStorage.setItem(`yahtzee-seat:${seat.roomId}`, seat.token);
          setRoomId(seat.roomId);
          setCredentials(seat);
          incomingChallengeRef.current = null;
          setIncomingChallenge(null);
          onlineModeRef.current = false;
          window.history.replaceState(null, "", `/yahtzee/multi?room=${seat.roomId}`);
        });
        connection.on("connect", async () => {
          setConnected(true);
          setError("");
          if (roomIdRef.current && tokenRef.current) {
            setConnecting(true);
            try {
              const result = await connection.timeout(10000).emitWithAck("room:join", {
                roomId: roomIdRef.current,
                token: tokenRef.current,
              });
              if (!active) return;
              if (!result.ok) {
                sessionStorage.removeItem(`yahtzee-seat:${roomIdRef.current}`);
                tokenRef.current = null;
                setCredentials(null);
                setRoom(null);
                setError(result.error);
                return;
              }
              setCredentials(result.value);
            } catch {
              if (active) setError("Could not rejoin the room. Check your connection and refresh.");
            } finally {
              if (active) setConnecting(false);
            }
          } else {
            setConnecting(false);
            if (onlineModeRef.current && profileRef.current) {
              try {
                const result = await connection.timeout(10000).emitWithAck("lobby:register", profileRef.current);
                if (!result.ok && active) setError(result.error);
              } catch {
                if (active) setError("Could not restore your online lobby connection.");
              }
            }
          }
        });
        connection.on("disconnect", (reason) => {
          setConnected(false);
          setSessionReady(false);
          setError(reason === "io server disconnect"
            ? "This player session was opened in another tab. Refresh to reconnect."
            : "Connection lost. Waiting to reconnect…");
        });
        connection.on("connect_error", () => {
          setConnecting(false);
          setConnected(false);
          setError("Could not connect to multiplayer. Check your connection.");
        });
        connection.connect();
      } catch (failure) {
        if (active) {
          setConnecting(false);
          setError(failure instanceof Error ? failure.message : "Could not start multiplayer.");
        }
      }
    }

    initialize();
    return () => {
      active = false;
      closeGameSocket(socket.current);
      socket.current = null;
    };
  }, []);

  function continueProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) return;
    setName(trimmedName);
    profileRef.current = { name: trimmedName };
    setStage("choices");
    setError("");
  }

  async function enterRoom() {
    const connection = socket.current;
    if (!connection?.connected || busy) return;
    setBusy(true);
    setError("");
    try {
      const result = roomId
        ? await connection.timeout(10000).emitWithAck("room:join", { roomId, name })
        : await connection.timeout(10000).emitWithAck("room:create", { name });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      onlineModeRef.current = false;
      const seat = result.value;
      roomIdRef.current = seat.roomId;
      tokenRef.current = seat.token;
      sessionStorage.setItem(`yahtzee-seat:${seat.roomId}`, seat.token);
      setRoomId(seat.roomId);
      setCredentials(seat);
      window.history.replaceState(null, "", `/yahtzee/multi?room=${seat.roomId}`);
    } catch {
      setError("The request timed out. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  async function findPlayers() {
    const connection = socket.current;
    if (!connection?.connected || busy) return;
    setBusy(true);
    setError("");
    try {
      const result = await connection.timeout(10000).emitWithAck("lobby:register", { name });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      profileRef.current = { name };
      onlineModeRef.current = true;
      setStage("online");
    } catch {
      setError("Could not join the online lobby. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  async function challengePlayer(targetId: string) {
    const connection = socket.current;
    if (!connection?.connected || busyPlayerId) return;
    setBusyPlayerId(targetId);
    setError("");
    try {
      const result = await connection.timeout(10000).emitWithAck("lobby:challenge", { targetId });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setOutgoingChallengeId(result.value.challengeId);
      outgoingChallengeRef.current = result.value.challengeId;
    } catch {
      setError("The player request timed out. Check your connection and try again.");
    } finally {
      setBusyPlayerId(null);
    }
  }

  async function respondToChallenge(accept: boolean) {
    const connection = socket.current;
    const challenge = incomingChallenge;
    if (!connection?.connected || !challenge || busy) return;
    setBusy(true);
    setError("");
    try {
      const result = await connection.timeout(10000).emitWithAck("lobby:respond", {
        challengeId: challenge.challengeId,
        accept,
      });
      if (!result.ok) {
        setError(result.error);
        incomingChallengeRef.current = null;
        setIncomingChallenge(null);
        return;
      }
      incomingChallengeRef.current = null;
      setIncomingChallenge(null);
    } catch {
      setError("Could not respond to the player request. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  async function cancelChallenge() {
    const connection = socket.current;
    if (!connection?.connected || !outgoingChallengeId) return;
    try {
      const result = await connection.timeout(10000).emitWithAck("lobby:cancel-challenge", {
        challengeId: outgoingChallengeId,
      });
      if (!result.ok) setError(result.error);
    } catch {
      setError("Could not cancel the player request. Check your connection and try again.");
    }
  }

  async function act(action: RoomAction) {
    const connection = socket.current;
    if (!connection?.connected) {
      setError("You are disconnected. Wait for the connection to return.");
      return;
    }
    try {
      const result = await connection.timeout(10000).emitWithAck("room:action", action);
      if (!result.ok) setError(result.error);
      else setError("");
    } catch {
      setError("The action timed out. Check the game state before trying again.");
    }
  }

  async function copyInvite() {
    try {
      await navigator.clipboard.writeText(`${origin}/yahtzee/multi?room=${roomId}`);
      setCopied(true);
    } catch {
      setError("Could not copy the invite. Select and copy the link instead.");
    }
  }

  if (!credentials || !room) {
    return (
      <main className={styles.lobby}>
        <div className={styles.lobbyCard}>
          <Link className={styles.back} href="/">
            <FontAwesomeIcon icon={faArrowLeft} aria-hidden="true" />
            Back to game modes
          </Link>
          <p className={styles.eyebrow}>BETTER TOGETHER</p>
          <Stepper steps={multiplayerSteps} currentStep={stage} ariaLabel="Multiplayer setup progress" />
          {stage === "profile" && (
            <>
              <h1>Meet your game self</h1>
              <p className={styles.description}>Choose a nickname before you join the lobby.</p>
              <form onSubmit={continueProfile} className={styles.form}>
                <label htmlFor="nickname">YOUR NICKNAME</label>
                <input id="nickname" value={name} onChange={(event) => setName(event.target.value)} maxLength={20} required placeholder="What should we call you?" />
                <button type="submit" disabled={!name.trim()}>Continue</button>
              </form>
            </>
          )}
          {stage === "choices" && (
            <>
              <h1>{roomId ? "You’re invited" : `Welcome, ${name}`}</h1>
              <p className={styles.description}>
                {roomId
                  ? "Join the private game using the link your friend shared."
                  : "Play a friend with a private link, or find someone who’s online now."}
              </p>
              <div className={styles.playChoices}>
                {roomId ? (
                  <button type="button" onClick={enterRoom} disabled={!connected || connecting || busy}>
                    {busy ? "Joining…" : "Join this game"}
                  </button>
                ) : (
                  <>
                    <button type="button" onClick={enterRoom} disabled={!connected || connecting || busy}>
                      <strong>{busy ? "Creating room…" : "Play with a friend"}</strong>
                      <span>Create a private room and share its link.</span>
                    </button>
                    <button type="button" onClick={findPlayers} disabled={!connected || connecting || busy}>
                      <strong>{busy ? "Opening lobby…" : "Find an online player"}</strong>
                      <span>See who’s available and send them a game request.</span>
                    </button>
                  </>
                )}
                <button type="button" className={styles.textButton} onClick={() => setStage("profile")}>Edit profile</button>
              </div>
            </>
          )}
          {stage === "online" && (
            <>
              <button
                type="button"
                className={styles.textButton}
                onClick={() => setStage("choices")}
                disabled={outgoingChallengeId !== null}
              >
                ← Game options
              </button>
              <h1>Players online</h1>
              <p className={styles.description}>Choose someone available to play. They’ll need to accept before the game starts.</p>
              {incomingChallenge && (
                <section className={styles.challenge} aria-label="Incoming game request">
                  <div className={styles.challengeText}>
                    <strong>{incomingChallenge.from.name} wants to play</strong>
                    <span>Would you like to start a game together?</span>
                  </div>
                  <button type="button" onClick={() => respondToChallenge(true)} disabled={busy}>Accept</button>
                  <button type="button" className={styles.declineButton} onClick={() => respondToChallenge(false)} disabled={busy}>Decline</button>
                </section>
              )}
              {outgoingChallengeId && (
                <div className={styles.pendingChallenge}>
                  <span>Waiting for their response…</span>
                  <button type="button" className={styles.textButton} onClick={cancelChallenge}>Cancel request</button>
                </div>
              )}
              {availablePlayers.length ? (
                <ul className={styles.playerList}>
                  {availablePlayers.map((player) => (
                    <li key={player.id}>
                      <span className={styles.playerIcon} aria-hidden="true">
                        <FontAwesomeIcon icon={faUser} />
                      </span>
                      <strong>{player.name}</strong>
                      <span className={styles.onlineStatus}>Available</span>
                      <button
                        type="button"
                        onClick={() => challengePlayer(player.id)}
                        disabled={!connected || busyPlayerId !== null || outgoingChallengeId !== null}
                      >
                        {busyPlayerId === player.id ? "Sending…" : "Invite"}
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className={styles.emptyPlayers}>No other players are available right now. Keep this page open and check back in a moment.</p>
              )}
            </>
          )}
          <p className={styles.connection}>{connecting ? "Connecting…" : connected ? "Ready to play" : "Disconnected"}</p>
          {error && <p className={styles.error} role="alert">{error}</p>}
        </div>
      </main>
    );
  }

  const activePlayer = room.players[room.currentPlayer];
  const ownPlayer = room.players[credentials.player];
  const otherPlayer = room.players[credentials.player === 0 ? 1 : 0];
  const ownRematchSuggested = room.rematchSuggestions[credentials.player];
  const otherRematchSuggested = room.rematchSuggestions[credentials.player === 0 ? 1 : 0];
  const ready = connected && sessionReady && room.players.length === 2 && room.players.every((player) => player.connected);
  const canPlay = ready && !room.finished && room.currentPlayer === credentials.player;
  const ownTotal = totals(ownPlayer.game).total;
  const otherTotal = otherPlayer ? totals(otherPlayer.game).total : null;
  const completionMessage = otherTotal === null
    ? "Game complete"
    : ownTotal === otherTotal
      ? "It's a tie"
      : ownTotal > otherTotal
        ? "You win"
        : "You lose";
  const invite = `${origin}/yahtzee/multi?room=${room.id}`;
  let instructions = "";
  if (!room.finished) {
    if (!connected) instructions = "Connection lost. Waiting to reconnect.";
    else if (!sessionReady) instructions = "Reconnecting to your room…";
    else if (room.players.length < 2) instructions = "Share the invite link and wait for your friend to join.";
    else if (!ready) instructions = "The game is paused until both players are connected.";
    else if (!canPlay) instructions = `Waiting for ${activePlayer.name} to finish their turn.`;
    else if (activePlayer.game.rollsLeft === 3) instructions = "Roll the dice to begin your turn.";
    else if (activePlayer.game.rollsLeft === 0) instructions = "Choose an available category to end your turn.";
    else instructions = "Tap a die to hold it, or choose a score to end your turn.";
  }

  return (
    <>
      <GameBoard
        game={activePlayer.game}
        scoreGame={ownPlayer.game}
        canPlay={canPlay}
        finished={room.finished}
        completionMessage={completionMessage}
        instructions={instructions}
        onRoll={() => act({ type: "roll" })}
        onHold={(id) => act({ type: "hold", id })}
        onScore={(category) => act({ type: "score", category })}
        onLeave={() => setConfirmLeave(true)}
        scoreTable={
          <MultiplayerScoreTable
            ownPlayer={ownPlayer}
            opponent={otherPlayer ?? null}
            options={canPlay ? scoreOptions(ownPlayer.game) : {}}
            onScore={(category) => act({ type: "score", category })}
          />
        }
      >
        <div className={styles.roomBar}>
          <div className={styles.players}>
            {room.players.map((player, index) => (
              <div className={`${styles.player} ${room.currentPlayer === index && !room.finished ? styles.activePlayer : ""}`} key={index}>
                <span className={styles.playerName}>{player.name}{index === credentials.player ? " (you)" : ""}</span>
                <strong>{totals(player.game).total}</strong>
                <small>{player.connected ? "Online" : "Disconnected"}</small>
              </div>
            ))}
            {room.players.length < 2 && <div className={styles.waiting}>Waiting for a friend…</div>}
          </div>
          <div className={styles.invite}>
            <label htmlFor="invite-link">INVITE LINK</label>
            <div>
              <input id="invite-link" value={invite} readOnly onFocus={(event) => event.target.select()} />
              <button type="button" onClick={copyInvite}>{copied ? "Copied" : "Copy"}</button>
            </div>
          </div>
          {room.finished && (
            <RematchDialog
              finished={room.finished}
              ownSuggested={ownRematchSuggested}
              otherSuggested={otherRematchSuggested}
              otherPlayerName={otherPlayer.name}
              disabled={!connected || !sessionReady}
              onSuggest={() => act({ type: "rematch" })}
            />
          )}
          {error && <p className={styles.roomError} role="alert">{error}</p>}
        </div>
      </GameBoard>
      <Dialog
        open={confirmLeave}
        title="Leave this room?"
        description="Your opponent will see you as disconnected. You can rejoin later using the room link."
        onClose={() => setConfirmLeave(false)}
        actions={
          <>
            <button type="button" onClick={() => setConfirmLeave(false)}>Stay in room</button>
            <button
              type="button"
              data-variant="primary"
              onClick={() => router.push("/")}
            >
              Leave room
            </button>
          </>
        }
      />
    </>
  );
}
