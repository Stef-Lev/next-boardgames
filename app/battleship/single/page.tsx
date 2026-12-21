"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { faArrowLeft } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import AudioSettings from "../../../components/shared/AudioSettings/AudioSettings";
import GameResult from "../../../components/shared/GameResult/GameResult";
import BoardPanel from "../../../components/battleship/BoardPanel/BoardPanel";
import FleetSetup from "../../../components/battleship/FleetSetup/FleetSetup";
import SeaBoard from "../../../components/battleship/SeaBoard/SeaBoard";
import SelectionCard from "../../../components/yahtzee/SelectionCard/SelectionCard";
import useGameAudio from "../../../components/battleship/hooks/useGameAudio";
import useDelayedValue from "../../../components/battleship/hooks/useDelayedValue";
import { cpuTarget, defeated, fire, FLEET, isSunk, randomFleet, shotEffect, type Board, type CpuDifficulty, type Position } from "../../../lib/battleship/battleship";
import styles from "./page.module.css";

const VIEW_DELAY = 1100;
type Phase = "setup" | "player" | "cpu" | "won" | "lost";

export default function SinglePage() {
  const t = useTranslations("battleship.single");
  const gameText = useTranslations("battleship");
  const [player, setPlayer] = useState<Board>({ ships: [], shots: [] });
  const [enemy, setEnemy] = useState<Board>({ ships: [], shots: [] });
  const [phase, setPhase] = useState<Phase>("setup");
  const [difficulty, setDifficulty] = useState<CpuDifficulty | null>(null);
  const [difficultyConfirmed, setDifficultyConfirmed] = useState(false);
  const [setupKey, setSetupKey] = useState(0);
  const cpuStreak = useRef(0);
  const { music, hit, bomb, preferences, startMusic, playEffect, updateMusicVolume, updateEffectsVolume, toggleMusicMute, toggleEffectsMute } = useGameAudio();
  const view = useDelayedValue(phase === "cpu" || phase === "lost" ? "own" : "enemy", VIEW_DELAY);

  useEffect(() => {
    if (phase !== "cpu") return;
    const timer = window.setTimeout(() => {
      const next = fire(player, cpuTarget(player, difficulty ?? "medium"));
      const shot = next.shots[next.shots.length - 1];
      playEffect(shotEffect(next, shot));
      setPlayer(next);
      cpuStreak.current = shot.hit ? cpuStreak.current + 1 : 0;
      setPhase(defeated(next) ? "lost" : shot.hit ? "cpu" : "player");
    }, cpuStreak.current ? 900 : VIEW_DELAY + 900);
    return () => window.clearTimeout(timer);
  }, [difficulty, phase, player, playEffect]);

  function attack(position: Position) {
    if (phase !== "player") return;
    const next = fire(enemy, position);
    const shot = next.shots[next.shots.length - 1];
    playEffect(shotEffect(next, shot));
    setEnemy(next);
    setPhase(defeated(next) ? "won" : shot.hit ? "player" : "cpu");
  }

  function reset() {
    setPlayer({ ships: [], shots: [] });
    setEnemy({ ships: [], shots: [] });
    cpuStreak.current = 0;
    setPhase("setup");
    setSetupKey((key) => key + 1);
  }

  const setup = phase === "setup";
  const choosingDifficulty = setup && !difficultyConfirmed;
  return (
    <main className={styles.page} onClick={startMusic}>
      <audio ref={music} src="/audio/battleship/music.mp3" loop preload="metadata" aria-hidden="true" />
      <audio ref={hit} src="/audio/battleship/hit.mp3" preload="auto" aria-hidden="true" />
      <audio ref={bomb} src="/audio/battleship/bomb.mp3" preload="auto" aria-hidden="true" />
      <div className={styles.shell}>
        <header className={styles.header}>
          {!choosingDifficulty && <Link className={styles.back} href="/"><FontAwesomeIcon icon={faArrowLeft} aria-hidden="true" /> {t("back")}</Link>}
          <div className={styles.headerActions}>
            <AudioSettings gameName={gameText("name")} gameCaption={gameText("caption")} logoSrc="/images/battleship/logo.svg"
              musicVolume={preferences.musicVolume} effectsVolume={preferences.effectsVolume}
              onMusicVolumeChange={updateMusicVolume} onEffectsVolumeChange={updateEffectsVolume}
              onToggleMusicMute={toggleMusicMute} onToggleEffectsMute={toggleEffectsMute} />
          </div>
        </header>
        {choosingDifficulty ? (
          <section className={styles.difficultyCard}>
            <Link className={styles.difficultyBack} href="/"><FontAwesomeIcon icon={faArrowLeft} aria-hidden="true" /> {t("back")}</Link>
            <p className={styles.eyebrow}>{t("eyebrow")}</p>
            <h1>{t("difficultyTitle")} <em>{t("difficultyEmphasis")}</em></h1>
            <p className={styles.difficultyIntro}>{t("difficultyIntro")}</p>
            <div className={styles.difficultyChoices} aria-label={t("difficultyLabel")}>
              {(["easy", "medium", "hard"] as const).map((level, index) => (
                <SelectionCard key={level} number={`0${index + 1}`} title={t(level)} description={t(`${level}Description`)}
                  selected={difficulty === level} onClick={() => setDifficulty(level)} />
              ))}
            </div>
            <button className={`${styles.primary} ${styles.difficultyStart}`} type="button" disabled={!difficulty}
              onClick={() => setDifficultyConfirmed(true)}>{t("start")}</button>
          </section>
        ) : (
          <>
            <div className={styles.heading}>
              <div>
                <p className={styles.eyebrow}>{t("eyebrow")}</p>
                <h1>{t(setup ? "setupTitle" : "gameTitle")} <em>{t(setup ? "setupEmphasis" : "gameEmphasis")}</em></h1>
              </div>
              {!setup && <button className={styles.secondary} type="button" onClick={reset}>{t("newGame")}</button>}
              {setup && difficultyConfirmed && difficulty && <button className={styles.secondary} type="button" onClick={() => {
                reset();
                setDifficulty(null);
                setDifficultyConfirmed(false);
              }}>{t("changeDifficulty")}</button>}
            </div>
            {setup ? <FleetSetup key={setupKey} ships={player.ships} onChange={(ships) => setPlayer({ ships, shots: [] })} onReset={reset}
              onReady={() => { if (difficulty && player.ships.length === FLEET.length) { setEnemy({ ships: randomFleet(), shots: [] }); setPhase("player"); } }} readyLabel={t("start")} /> : <>
              <p className={styles.status} aria-live="polite">{t(phase)}</p>
              <div className={styles.stage}>
                <div className={styles.boards} data-view={view}>
                  <BoardPanel eyebrow={t("targetEyebrow")} title={t("enemyWaters")} status={t("shipsLeft", { count: enemy.ships.filter((ship) => !isSunk(ship, enemy.shots)).length })}>
                    <SeaBoard board={enemy} reveal={phase === "lost"} highlightSunk disabled={phase !== "player"} onSelect={attack} label={t("enemyWaters")} />
                  </BoardPanel>
                  <BoardPanel eyebrow={t("defendEyebrow")} title={t("yourWaters")} status={t("shipsLeft", { count: player.ships.filter((ship) => !isSunk(ship, player.shots)).length })}>
                    <SeaBoard board={player} reveal disabled label={t("yourWaters")} />
                  </BoardPanel>
                </div>
                {(phase === "won" || phase === "lost") && <GameResult outcome={phase === "won" ? "win" : "lose"} />}
              </div>
            </>}
          </>
        )}
      </div>
    </main>
  );
}
