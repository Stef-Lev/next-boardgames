"use client";

import type { IncomingChallenge, LobbyPlayer } from "../../../lib/shared/player-lobby";
import styles from "./OnlinePlayers.module.css";

type Props = {
  players: LobbyPlayer[];
  incomingChallenge: IncomingChallenge | null;
  outgoingChallengeId: string | null;
  busyPlayerId: string | null;
  busy: boolean;
  error: string;
  onChallenge: (playerId: string) => void;
  onRespond: (accept: boolean) => void;
  onCancel: () => void;
};

export default function OnlinePlayers({
  players, incomingChallenge, outgoingChallengeId, busyPlayerId, busy, error,
  onChallenge, onRespond, onCancel,
}: Props) {
  return (
    <section className={styles.panel} aria-labelledby="online-players-title">
      <h2 id="online-players-title">Players online</h2>
      <p className={styles.description}>Invite someone who’s available. They’ll need to accept before the game starts.</p>
      {incomingChallenge && (
        <div className={styles.challenge}>
          <div>
            <strong>{incomingChallenge.from.name} wants to play</strong>
            <span>Would you like to start a game together?</span>
          </div>
          <button type="button" onClick={() => onRespond(true)} disabled={busy}>Accept</button>
          <button className={styles.secondary} type="button" onClick={() => onRespond(false)} disabled={busy}>Decline</button>
        </div>
      )}
      {outgoingChallengeId && (
        <div className={styles.pending}>
          <span>Waiting for their response…</span>
          <button className={styles.textButton} type="button" onClick={onCancel}>Cancel request</button>
        </div>
      )}
      {players.length ? (
        <ul className={styles.list}>
          {players.map((player) => (
            <li key={player.id}>
              <strong>{player.name}</strong>
              <span className={styles.available}>Available</span>
              <button
                type="button"
                onClick={() => onChallenge(player.id)}
                disabled={busyPlayerId !== null || outgoingChallengeId !== null}
              >
                {busyPlayerId === player.id ? "Sending…" : "Invite"}
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className={styles.empty}>No other players are available right now. Keep this page open and check back in a moment.</p>
      )}
      {error && <p className={styles.error} role="alert">{error}</p>}
    </section>
  );
}
