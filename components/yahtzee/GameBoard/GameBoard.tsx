"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import AudioSettings from "../../shared/AudioSettings/AudioSettings";
import GameResult from "../../shared/GameResult/GameResult";
import Die from "../Die/Die";
import ScoreTable from "../ScoreTable/ScoreTable";
import YahtzeeCelebration from "../YahtzeeCelebration/YahtzeeCelebration";
import { categories, isNewYahtzeeRoll, scoreOptions, totals, type Category, type Game } from "../../../lib/yahtzee/yahtzee";
import styles from "./GameBoard.module.css";

type AudioPreferences = {
  musicVolume: number;
  effectsVolume: number;
  lastMusicVolume: number;
  lastEffectsVolume: number;
};

type StoredAudioSettings = Pick<AudioPreferences, "musicVolume" | "effectsVolume"> &
  Partial<Pick<AudioPreferences, "lastMusicVolume" | "lastEffectsVolume">> & {
  musicMuted?: boolean;
  effectsMuted?: boolean;
};

const defaultAudioSettings: AudioPreferences = {
  musicVolume: 20,
  effectsVolume: 100,
  lastMusicVolume: 20,
  lastEffectsVolume: 100,
};

function isValidVolume(volume: unknown): volume is number {
  return typeof volume === "number" && Number.isFinite(volume) && volume >= 0 && volume <= 100;
}

function isAudioSettings(value: unknown): value is StoredAudioSettings {
  if (typeof value !== "object" || value === null) return false;
  if (!("musicVolume" in value) || !("effectsVolume" in value)) return false;
  const validVolumes = isValidVolume(value.musicVolume) && isValidVolume(value.effectsVolume) &&
    (!("lastMusicVolume" in value) || isValidVolume(value.lastMusicVolume)) &&
    (!("lastEffectsVolume" in value) || isValidVolume(value.lastEffectsVolume));
  const validMuteSettings = (!("musicMuted" in value) || typeof value.musicMuted === "boolean") &&
    (!("effectsMuted" in value) || typeof value.effectsMuted === "boolean");
  return validVolumes && validMuteSettings;
}

function getAudioSettings(): AudioPreferences {
  if (typeof window === "undefined") return defaultAudioSettings;
  try {
    const stored = window.localStorage.getItem("yahtzee-audio-settings");
    if (stored) {
      const parsed: unknown = JSON.parse(stored);
      if (isAudioSettings(parsed)) {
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
  return defaultAudioSettings;
}

type Props = {
  game: Game;
  scoreGame: Game;
  canPlay: boolean;
  finished: boolean;
  completionMessage: string;
  singlePlayer?: boolean;
  instructions: string;
  onRoll: () => void;
  onHold: (id: number) => void;
  onScore: (category: Category) => void;
  onReset?: () => void;
  onLeave?: () => void;
  scoreTable?: ReactNode;
  children?: ReactNode;
  className?: string;
};

export default function GameBoard({
  game, scoreGame, canPlay, finished, completionMessage, singlePlayer = false, instructions,
  onRoll, onHold, onScore, onReset, onLeave, scoreTable, children, className = "",
}: Props) {
  const t = useTranslations("yahtzee.board");
  const gameText = useTranslations("yahtzee");
  const [audioSettings, setAudioSettings] = useState(getAudioSettings);
  const { musicVolume, effectsVolume, lastMusicVolume, lastEffectsVolume } = audioSettings;
  const backgroundMusic = useRef<HTMLAudioElement | null>(null);
  const diceRollSound = useRef<HTMLAudioElement | null>(null);
  const yahtzeeSound = useRef<HTMLAudioElement | null>(null);
  const musicStarted = useRef(false);
  const previousGame = useRef(game);
  const turn = categories.filter((category) => game.scores[category] !== null).length + 1;
  const heldCount = game.dice.filter((die) => die.held).length;
  const total = totals(scoreGame).total;
  const options = canPlay && scoreGame === game ? scoreOptions(game) : {};

  function updateMusicVolume(volume: number) {
    setAudioSettings((settings) => ({
      ...settings,
      musicVolume: volume,
      lastMusicVolume: volume > 0 ? volume : settings.lastMusicVolume,
    }));
  }

  function updateEffectsVolume(volume: number) {
    setAudioSettings((settings) => ({
      ...settings,
      effectsVolume: volume,
      lastEffectsVolume: volume > 0 ? volume : settings.lastEffectsVolume,
    }));
    for (const sound of [diceRollSound.current, yahtzeeSound.current]) {
      if (!sound) continue;
      sound.volume = volume / 100;
      if (volume === 0) sound.pause();
    }
  }

  function toggleMusicMute() {
    const nextVolume = musicVolume === 0 ? lastMusicVolume : 0;
    updateMusicVolume(nextVolume);
    if (nextVolume === 0) {
      const music = backgroundMusic.current;
      if (music) {
        music.muted = true;
        music.pause();
      }
    } else {
      playMusic(nextVolume);
    }
  }

  function toggleEffectsMute() {
    updateEffectsVolume(effectsVolume === 0 ? lastEffectsVolume : 0);
  }

  useEffect(() => {
    try {
      window.localStorage.setItem("yahtzee-audio-settings", JSON.stringify(audioSettings));
    } catch (error) {
      console.error("Could not save audio settings", error);
    }
  }, [audioSettings]);

  useEffect(() => {
    const music = backgroundMusic.current;
    if (!music) return;
    music.volume = musicVolume / 100;
    music.muted = musicVolume === 0;
    if (musicVolume === 0) {
      music.pause();
    } else if (!musicStarted.current) {
      musicStarted.current = true;
      void music.play().catch(() => music.pause());
    }
  }, [musicVolume]);

  function playMusic(volume = musicVolume) {
    const music = backgroundMusic.current;
    if (!music || volume === 0) return;
    music.muted = false;
    music.volume = volume / 100;
    void music.play().catch(() => music.pause());
  }

  useEffect(() => {
    const previous = previousGame.current;
    const rolledDice = game.rollsLeft < previous.rollsLeft &&
      game.dice.some((die, index) => die.rollId > (previous.dice[index]?.rollId ?? 0));

    if (rolledDice && effectsVolume > 0) {
      const rollSound = diceRollSound.current ?? new Audio("/audio/yahtzee/dice_roll.mp3");
      diceRollSound.current = rollSound;
      rollSound.volume = effectsVolume / 100;
      rollSound.currentTime = 0;
      void rollSound.play().catch(() => rollSound.pause());

      if (isNewYahtzeeRoll(previous, game)) {
        const yahtzee = yahtzeeSound.current ?? new Audio("/audio/yahtzee/yahtzee.mp3");
        yahtzeeSound.current = yahtzee;
        yahtzee.volume = effectsVolume / 100;
        yahtzee.currentTime = 0;
        void yahtzee.play().catch(() => yahtzee.pause());
      }
    }

    previousGame.current = game;
  }, [effectsVolume, game]);

  return (
    <main className={`${styles.page} ${className}`}>
      <audio ref={backgroundMusic} src="/audio/yahtzee/yahtzee_night.mp3" loop preload="auto" aria-hidden="true" />
      <YahtzeeCelebration game={game} />
      <div className={`${styles.game} ${children ? styles.multiplayer : ""} ${singlePlayer ? styles.singlePlayer : ""}`}>
        <header className={styles.topbar}>
          <Link className={styles.brand} href="/" aria-label={t("home")}>
            <Image className={styles.brandIcon} src="/images/yahtzee/logo.svg" alt="" width={42} height={42} />
            <div>
              <span className={styles.brandCaption}>{gameText("caption")}</span>
              <h1>{gameText("name")}<span>.</span></h1>
            </div>
          </Link>
          <div className={styles.topbarActions}>
            <div className={styles.headerStat}>
              <span>{t("turn")}</span>
              <strong>{finished ? 13 : turn}<small> / 13</small></strong>
            </div>
            <div className={`${styles.headerStat} ${styles.headerTotal}`}>
              <span>{t("totalScore")}</span>
              <strong>{total}</strong>
            </div>
            <AudioSettings gameName={gameText("name")} gameCaption={gameText("caption")} logoSrc="/images/yahtzee/logo.svg"
              musicVolume={musicVolume} effectsVolume={effectsVolume}
              onMusicVolumeChange={(volume) => { updateMusicVolume(volume); if (volume > 0) playMusic(volume); }}
              onEffectsVolumeChange={updateEffectsVolume} onToggleMusicMute={toggleMusicMute}
              onToggleEffectsMute={toggleEffectsMute} onOpen={playMusic} />
            {onReset ? (
              <button type="button" className={styles.resetButton} onClick={onReset}>{t("newGame")}</button>
            ) : onLeave ? (
              <button type="button" className={`${styles.homeLink} ${styles.leaveButton}`} onClick={onLeave}>{t("leaveRoom")}</button>
            ) : (
              <Link className={styles.homeLink} href="/">{t("leaveRoom")}</Link>
            )}
          </div>
        </header>
        {children}
        <div className={styles.workspace}>
          <section className={styles.playArea} aria-label={t("playArea")}>
            <div className={styles.diceSection}>
              <div className={styles.board}>
                <div className={styles.boardHeading}>
                  <span>{t("theRoll")}</span>
                  <span>{t("heldCount", { count: heldCount })}</span>
                </div>
                <div className={styles.dice}>
                  {game.dice.map((die) => (
                    <Die key={die.id} die={die} disabled={!canPlay || game.rollsLeft === 3 || finished} onToggle={onHold} />
                  ))}
                </div>
                <p className={styles.boardHint}>{t("hint")}</p>
              </div>
              <div className={styles.heldHeader}>
                <span>{t("heldDice")}</span>
                <span>{heldCount} / 5</span>
              </div>
              <div className={styles.heldSlots} aria-hidden="true">
                {game.dice.map((die) => (
                  <span key={die.id} className={`${styles.heldSlot} ${die.held ? styles.heldSlotActive : ""}`}>
                    {die.held ? die.value : "·"}
                  </span>
                ))}
              </div>
            </div>
            <div className={styles.controlsSection}>
              <div className={styles.controls}>
                <button type="button" className={styles.rollButton} onClick={onRoll} disabled={!canPlay || game.rollsLeft === 0 || finished}>
                  {t("rollDice")}
                </button>
                <div className={styles.rolls}>
                  <span>{t("rollsLeft")}</span>
                  <div className={styles.rollIndicators} aria-label={t("rollsLeftLabel", { count: game.rollsLeft })}>
                    {[1, 2, 3].map((number) => (
                      <span key={number} className={number <= game.rollsLeft ? styles.rollAvailable : ""} aria-hidden="true">
                        {number}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
              {!finished && <p className={styles.instructions} aria-live="polite">{instructions}</p>}
            </div>
          </section>
          <section className={styles.scoreArea} aria-labelledby="scorecard-title">
            <div className={styles.scoreHeading}>
              <div>
                <p className={styles.eyebrow}>{t("scoreEyebrow")}</p>
                <h2 id="scorecard-title">{t("scorecard")}</h2>
              </div>
              <span className={styles.scoreHint}>{t("scoreHintFirst")}<br />{t("scoreHintSecond")}</span>
            </div>
            {scoreTable ?? <ScoreTable game={scoreGame} options={options} onScore={onScore} />}
          </section>
          {finished && (
            <GameResult title={completionMessage}><p>{t.rich("points", { total, score: (chunks) => <strong>{chunks}</strong> })}</p></GameResult>
          )}
        </div>
      </div>
    </main>
  );
}
