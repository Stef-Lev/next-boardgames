"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import AudioSettings from "../../shared/AudioSettings/AudioSettings";
import useHydratedAudioPreferences, {
  defaultAudioPreferences,
  type AudioPreferences,
} from "../../shared/AudioSettings/useHydratedAudioPreferences";
import Brand from "../../shared/Brand/Brand";
import Dialog from "../../shared/Dialog/Dialog";
import GameResult from "../../shared/GameResult/GameResult";
import TutorialCard from "../../shared/TutorialCard/TutorialCard";
import OthelloBoard from "../OthelloBoard/OthelloBoard";
import { getGameOutcome, type Board, type CpuDifficulty, type Player, type Position } from "../../../lib/othello/othello";
import styles from "./GamePanel.module.css";

type PendingAction = "new-game" | "difficulty" | "leave";

type StoredAudioPreferences = Pick<AudioPreferences, "musicVolume" | "effectsVolume"> &
  Partial<Pick<AudioPreferences, "lastMusicVolume" | "lastEffectsVolume">> & {
    musicMuted?: boolean;
    effectsMuted?: boolean;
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
  const t = useTranslations("othello.panel");
  const gameText = useTranslations("othello");
  const difficultyText = useTranslations("othello.difficulty");
  const router = useRouter();
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(null);
  const { preferences: audioPreferences, setPreferences: setAudioPreferences, ready: audioReady } =
    useHydratedAudioPreferences(loadAudioPreferences);
  const { musicVolume, effectsVolume, lastMusicVolume, lastEffectsVolume } = audioPreferences;
  const backgroundMusic = useRef<HTMLAudioElement | null>(null);
  const moveSound = useRef<HTMLAudioElement | null>(null);
  const blackScore = board.flat().filter((cell) => cell === 1).length;
  const whiteScore = board.flat().filter((cell) => cell === 2).length;
  const outcome = turn === null ? getGameOutcome(board, playerColor) : null;
  const gameInProgress = turn !== null && (lastMove != null || blackScore + whiteScore > 4);

  useEffect(() => {
    if (!audioReady) return;
    try {
      window.localStorage.setItem("othello-audio-settings", JSON.stringify(audioPreferences));
    } catch (error) {
      console.error("Could not save audio settings", error);
    }
  }, [audioPreferences, audioReady]);

  useEffect(() => {
    if (!audioReady) return;
    const music = backgroundMusic.current;
    if (!music) return;
    music.volume = musicVolume / 100;
    music.muted = musicVolume === 0;
    if (musicVolume === 0) {
      music.pause();
      return;
    }
    void music.play().catch(() => music.pause());
  }, [audioReady, musicVolume]);

  useEffect(() => {
    if (!audioReady) return;
    const sound = moveSound.current;
    if (!sound) return;
    sound.volume = effectsVolume / 100;
    sound.muted = effectsVolume === 0;
    if (effectsVolume === 0) {
      sound.pause();
      sound.currentTime = 0;
    }
  }, [audioReady, effectsVolume]);

  useEffect(() => () => {
    backgroundMusic.current?.pause();
    moveSound.current?.pause();
  }, []);

  function playMusic(volume = musicVolume) {
    const music = backgroundMusic.current;
    if (!audioReady || !music || volume === 0) return;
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
    if (audioReady && effectsVolume > 0 && moveSound.current) {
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
    ? t("changeDifficulty")
    : pendingAction === "leave"
      ? inviteCode ? t("leaveRoomTitle") : t("leaveGameTitle")
      : t("newGameTitle");
  const dialogDescription = pendingAction === "leave" && inviteCode
    ? t("leaveRoomDescription")
    : pendingAction === "new-game"
      ? t("newGameDescription")
      : t("progressLost");
  const cancelLabel = t(pendingAction === "leave" && inviteCode ? "stay" : "keepPlaying");
  const confirmLabel = pendingAction === "difficulty"
    ? t("chooseDifficulty")
    : pendingAction === "leave"
      ? inviteCode ? t("leaveRoom") : t("leaveGame")
      : t("startNewGame");

  return (
    <main className={`${styles.page} ${className}`}>
      <audio ref={backgroundMusic} src="/audio/othello/othello_night.mp3" loop preload="auto" aria-hidden="true" />
      <audio ref={moveSound} src="/audio/othello/clicking-effect.mp3" preload="auto" aria-hidden="true" />
      <div className={styles.shell}>
        <header className={styles.header}>
          <Brand name={gameText("name")} caption={gameText("caption")} logoSrc="/images/othello/logo.svg" />
          <div className={styles.headerActions}>
            {onDifficultyChange && <button className={styles.secondaryButton} onClick={() => requestAction("difficulty")} type="button">{t("changeLevel")}</button>}
            {onNewGame && <button className={styles.secondaryButton} onClick={() => requestAction("new-game")} type="button">{t("newGame")}</button>}
            <button className={styles.secondaryButton} onClick={() => requestAction("leave")} type="button">{t("leaveGame")}</button>
            <AudioSettings
              gameName={gameText("name")} gameCaption={gameText("caption")} logoSrc="/images/othello/logo.svg"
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
          <section className={styles.playArea} aria-label={t("gameLabel")}>
            <div className={styles.gameHeading}>
              <div className={styles.gameTitle}>
                <p className={styles.eyebrow}>{t("eyebrow")}</p>
                <h1>{t("heading")}</h1>
              </div>
              <div className={styles.gameMeta}>
                <p className={styles.status} aria-live="polite">
                  {outcome ? t(outcome) : status}
                </p>
                {difficulty && <p className={styles.difficulty}>{t("cpuLevel")} <strong>{difficultyText(difficulty)}</strong></p>}
                {inviteCode && (
                  <p className={styles.inviteCode}>{t("inviteCode")} <strong>{inviteCode}</strong><span>{t("share")}</span></p>
                )}
              </div>
            </div>
            <div className={styles.players}>
              <div className={`${styles.player} ${turn === 1 ? styles.active : ""}`}>
                <span className={`${styles.playerDisc} ${styles.blackDisc}`} />
                <span className={styles.playerName}><small>{t("black")}</small><strong>{blackName}</strong></span>
                <strong className={styles.score}>{blackScore}</strong>
              </div>
              <span className={styles.vs}>{t("versus")}</span>
              <div className={`${styles.player} ${turn === 2 ? styles.active : ""}`}>
                <span className={`${styles.playerDisc} ${styles.whiteDisc}`} />
                <span className={styles.playerName}><small>{t("white")}</small><strong>{whiteName}</strong></span>
                <strong className={styles.score}>{whiteScore}</strong>
              </div>
            </div>
            <div className={styles.boardContainer}>
              <OthelloBoard board={board} moves={moves} disabled={busy || turn === null} lastMove={lastMove} onMove={handleMove} />
              {outcome && <GameResult outcome={outcome} />}
            </div>
            <p className={styles.boardNote}>{t("boardNote")}</p>
          </section>
          <TutorialCard as="aside" className={styles.sidePanel} aboveTitle={t("rulesEyebrow")}
            title={<>{t("rulesTitleFirst")}<br />{t("rulesTitleSecond")}</>}>
            <p className={styles.rulesDescription}>{t("rulesDescription")}</p>
            <div className={styles.rule}>
              <span>01</span><p>{t("rule1")}</p>
              <span>02</span><p>{t("rule2")}</p>
              <span>03</span><p>{t("rule3")}</p>
            </div>
            <div className={styles.winNote}>{t("winNote")}</div>
          </TutorialCard>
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
