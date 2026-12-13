"use client";

import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import AudioSettings from "../../shared/AudioSettings/AudioSettings";
import Dialog from "../../shared/Dialog/Dialog";
import GameResult from "../../shared/GameResult/GameResult";
import OthelloBoard from "../OthelloBoard/OthelloBoard";
import { getGameOutcome, type Board, type CpuDifficulty, type Player, type Position } from "../../../lib/othello/othello";
import styles from "./GamePanel.module.css";

type PendingAction = "new-game" | "difficulty" | "leave";

type AudioPreferences = {
  musicVolume: number;
  effectsVolume: number;
  lastMusicVolume: number;
  lastEffectsVolume: number;
};

type StoredAudioPreferences = Pick<AudioPreferences, "musicVolume" | "effectsVolume"> &
  Partial<Pick<AudioPreferences, "lastMusicVolume" | "lastEffectsVolume">> & {
    musicMuted?: boolean;
    effectsMuted?: boolean;
  };

const defaultAudioPreferences: AudioPreferences = {
  musicVolume: 20,
  effectsVolume: 100,
  lastMusicVolume: 20,
  lastEffectsVolume: 100,
};

function isValidVolume(volume: unknown): volume is number {
  return typeof volume === "number" && Number.isFinite(volume) && volume >= 0 && volume <= 100;
}

function isStoredAudioPreferences(value: unknown): value is StoredAudioPreferences {
  if (typeof value !== "object" || value === null) return false;
  if (!("musicVolume" in value) || !("effectsVolume" in value)) return false;
  return isValidVolume(value.musicVolume) && isValidVolume(value.effectsVolume) &&
    (!("lastMusicVolume" in value) || isValidVolume(value.lastMusicVolume)) &&
    (!("lastEffectsVolume" in value) || isValidVolume(value.lastEffectsVolume)) &&
    (!("musicMuted" in value) || typeof value.musicMuted === "boolean") &&
    (!("effectsMuted" in value) || typeof value.effectsMuted === "boolean");
}

function loadAudioPreferences(): AudioPreferences {
  if (typeof window === "undefined") return defaultAudioPreferences;
  try {
    const stored = window.localStorage.getItem("othello-audio-settings");
    if (stored) {
      const parsed: unknown = JSON.parse(stored);
      if (isStoredAudioPreferences(parsed)) {
        return {
          musicVolume: parsed.musicMuted ? 0 : parsed.musicVolume,
          effectsVolume: parsed.effectsMuted ? 0 : parsed.effectsVolume,
          lastMusicVolume: parsed.lastMusicVolume && parsed.lastMusicVolume > 0
            ? parsed.lastMusicVolume
            : parsed.musicVolume || 50,
          lastEffectsVolume: parsed.lastEffectsVolume && parsed.lastEffectsVolume > 0
            ? parsed.lastEffectsVolume
            : parsed.effectsVolume || 50,
        };
      }
    }
  } catch (error) {
    console.error("Could not load saved audio settings", error);
  }
  return defaultAudioPreferences;
}

type Props = {
  board: Board;
  turn: Player | null;
  moves: Position[];
  blackName: string;
  whiteName: string;
  playerColor: Player;
  status: string;
  busy?: boolean;
  lastMove?: Position | null;
  inviteCode?: string;
  difficulty?: CpuDifficulty;
  onMove: (position: Position) => void;
  onNewGame?: () => void;
  onDifficultyChange?: () => void;
  className?: string;
};

export default function GamePanel({
  board, turn, moves, blackName, whiteName, playerColor, status, busy = false, lastMove, inviteCode, difficulty, onMove, onNewGame, onDifficultyChange, className = "",
}: Props) {
  const router = useRouter();
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(null);
  const [audioPreferences, setAudioPreferences] = useState(loadAudioPreferences);
  const { musicVolume, effectsVolume, lastMusicVolume, lastEffectsVolume } = audioPreferences;
  const backgroundMusic = useRef<HTMLAudioElement | null>(null);
  const moveSound = useRef<HTMLAudioElement | null>(null);
  const blackScore = board.flat().filter((cell) => cell === 1).length;
  const whiteScore = board.flat().filter((cell) => cell === 2).length;
  const outcome = turn === null ? getGameOutcome(board, playerColor) : null;
  const gameInProgress = turn !== null && (lastMove != null || blackScore + whiteScore > 4);

  useEffect(() => {
    try {
      window.localStorage.setItem("othello-audio-settings", JSON.stringify(audioPreferences));
    } catch (error) {
      console.error("Could not save audio settings", error);
    }
  }, [audioPreferences]);

  useEffect(() => {
    const music = backgroundMusic.current;
    if (!music) return;
    music.volume = musicVolume / 100;
    music.muted = musicVolume === 0;
    if (musicVolume === 0) {
      music.pause();
      return;
    }
    void music.play().catch(() => music.pause());
  }, [musicVolume]);

  useEffect(() => {
    const sound = moveSound.current;
    if (!sound) return;
    sound.volume = effectsVolume / 100;
    sound.muted = effectsVolume === 0;
    if (effectsVolume === 0) {
      sound.pause();
      sound.currentTime = 0;
    }
  }, [effectsVolume]);

  useEffect(() => () => {
    backgroundMusic.current?.pause();
    moveSound.current?.pause();
  }, []);

  function playMusic(volume = musicVolume) {
    const music = backgroundMusic.current;
    if (!music || volume === 0) return;
    music.volume = volume / 100;
    music.muted = false;
    void music.play().catch(() => music.pause());
  }

  function updateMusicVolume(volume: number) {
    setAudioPreferences((preferences) => ({
      ...preferences,
      musicVolume: volume,
      lastMusicVolume: volume > 0 ? volume : preferences.lastMusicVolume,
    }));
    const music = backgroundMusic.current;
    if (!music) return;
    music.volume = volume / 100;
    music.muted = volume === 0;
    if (volume === 0) music.pause();
    else playMusic(volume);
  }

  function updateEffectsVolume(volume: number) {
    setAudioPreferences((preferences) => ({
      ...preferences,
      effectsVolume: volume,
      lastEffectsVolume: volume > 0 ? volume : preferences.lastEffectsVolume,
    }));
    const sound = moveSound.current;
    if (!sound) return;
    sound.volume = volume / 100;
    sound.muted = volume === 0;
    if (volume === 0) {
      sound.pause();
      sound.currentTime = 0;
    }
  }

  function toggleMusicMute() {
    updateMusicVolume(musicVolume === 0 ? lastMusicVolume : 0);
  }

  function toggleEffectsMute() {
    updateEffectsVolume(effectsVolume === 0 ? lastEffectsVolume : 0);
  }

  function handleMove(position: Position) {
    if (effectsVolume > 0 && moveSound.current) {
      moveSound.current.volume = effectsVolume / 100;
      moveSound.current.muted = false;
      moveSound.current.currentTime = 0;
      void moveSound.current.play().catch(() => moveSound.current?.pause());
    }
    onMove(position);
  }

  function performAction(action: PendingAction) {
    if (action === "new-game") onNewGame?.();
    else if (action === "difficulty") onDifficultyChange?.();
    else router.push("/");
  }

  function requestAction(action: PendingAction) {
    const shouldConfirm = action === "new-game"
      ? turn !== null
      : gameInProgress || (action === "leave" && Boolean(inviteCode));
    if (shouldConfirm) {
      setPendingAction(action);
      return;
    }
    performAction(action);
  }

  const dialogTitle = pendingAction === "difficulty"
    ? "Change CPU difficulty?"
    : pendingAction === "leave"
      ? inviteCode ? "Leave this room?" : "Leave this game?"
      : "Start a new game?";
  const dialogDescription = pendingAction === "leave" && inviteCode
    ? "Your opponent will see you as disconnected. You can rejoin using the room code."
    : pendingAction === "new-game"
      ? "Your current game will be discarded."
      : "Your current game progress will be lost.";
  const cancelLabel = pendingAction === "leave" && inviteCode ? "Stay in room" : "Keep playing";
  const confirmLabel = pendingAction === "difficulty"
    ? "Choose difficulty"
    : pendingAction === "leave"
      ? inviteCode ? "Leave room" : "Leave game"
      : "Start new game";

  return (
    <main className={`${styles.page} ${className}`}>
      <audio ref={backgroundMusic} src="/audio/othello/othello_night.mp3" loop preload="auto" aria-hidden="true" />
      <audio ref={moveSound} src="/audio/othello/clicking-effect.mp3" preload="auto" aria-hidden="true" />
      <div className={styles.shell}>
        <header className={styles.header}>
          <Link className={styles.brand} href="/">
            <Image className={styles.brandMark} src="/images/othello/logo.svg" alt="" width={42} height={42} />
            <span><small>THE STRATEGY CLASSIC</small><strong>Othello<span>.</span></strong></span>
          </Link>
          <div className={styles.headerActions}>
            {onDifficultyChange && <button className={styles.secondaryButton} onClick={() => requestAction("difficulty")} type="button">Change level</button>}
            {onNewGame && <button className={styles.secondaryButton} onClick={() => requestAction("new-game")} type="button">New game</button>}
            <button className={styles.secondaryButton} onClick={() => requestAction("leave")} type="button">Leave game</button>
            <AudioSettings
              gameName="Othello" gameCaption="THE STRATEGY CLASSIC" logoSrc="/images/othello/logo.svg"
              musicVolume={musicVolume}
              effectsVolume={effectsVolume}
              onMusicVolumeChange={updateMusicVolume}
              onEffectsVolumeChange={updateEffectsVolume}
              onToggleMusicMute={toggleMusicMute}
              onToggleEffectsMute={toggleEffectsMute}
              onOpen={() => playMusic()}
            />
          </div>
        </header>
        <div className={styles.game}>
          <section className={styles.playArea} aria-label="Othello game">
            <div className={styles.gameHeading}>
              <div className={styles.gameTitle}>
                <p className={styles.eyebrow}>THE BOARD IS YOURS</p>
                <h1>Think ahead.</h1>
              </div>
              <div className={styles.gameMeta}>
                <p className={styles.status} aria-live="polite">
                  {outcome === "win" ? "You win! The board is yours." : outcome === "lose" ? "You lose this round." : outcome === "draw" ? "The game is a draw." : status}
                </p>
                {difficulty && <p className={styles.difficulty}>CPU LEVEL <strong>{difficulty}</strong></p>}
                {inviteCode && (
                  <p className={styles.inviteCode}>INVITE CODE <strong>{inviteCode}</strong><span>Share this with your opponent.</span></p>
                )}
              </div>
            </div>
            <div className={styles.players}>
              <div className={`${styles.player} ${turn === 1 ? styles.active : ""}`}>
                <span className={`${styles.playerDisc} ${styles.blackDisc}`} />
                <span className={styles.playerName}><small>BLACK</small><strong>{blackName}</strong></span>
                <strong className={styles.score}>{blackScore}</strong>
              </div>
              <span className={styles.vs}>VS</span>
              <div className={`${styles.player} ${turn === 2 ? styles.active : ""}`}>
                <span className={`${styles.playerDisc} ${styles.whiteDisc}`} />
                <span className={styles.playerName}><small>WHITE</small><strong>{whiteName}</strong></span>
                <strong className={styles.score}>{whiteScore}</strong>
              </div>
            </div>
            <div className={styles.boardContainer}>
              <OthelloBoard board={board} moves={moves} disabled={busy || turn === null} lastMove={lastMove} onMove={handleMove} />
              {outcome && <GameResult outcome={outcome} />}
            </div>
            <p className={styles.boardNote}>Tap a glowing square to place your disc and flip the line.</p>
          </section>
          <aside className={styles.sidePanel}>
            <p className={styles.eyebrow}>HOW TO WIN</p>
            <h2>More discs.<br />Better position.</h2>
            <p>Place a disc to trap your opponent’s pieces between yours. Every trapped disc flips to your color.</p>
            <div className={styles.rule}>
              <span>01</span><p>Black moves first. Take turns placing one disc.</p>
              <span>02</span><p>You must flip at least one opponent disc to play.</p>
              <span>03</span><p>If no move is possible, your turn is skipped.</p>
            </div>
            <div className={styles.winNote}>The game ends when neither player can move. Most discs wins.</div>
          </aside>
        </div>
      </div>
      <Dialog
        open={pendingAction !== null}
        title={dialogTitle}
        description={dialogDescription}
        onClose={() => setPendingAction(null)}
        actions={
          <>
            <button type="button" onClick={() => setPendingAction(null)}>{cancelLabel}</button>
            <button
              type="button"
              data-variant="primary"
              onClick={() => {
                if (!pendingAction) return;
                const action = pendingAction;
                setPendingAction(null);
                performAction(action);
              }}
            >
              {confirmLabel}
            </button>
          </>
        }
      />
    </main>
  );
}
