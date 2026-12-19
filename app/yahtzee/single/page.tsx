"use client";

import { useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { faArrowLeft } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import CpuGame from "../../../components/yahtzee/CpuGame/CpuGame";
import SoloGame from "../../../components/yahtzee/SoloGame/SoloGame";
import SelectionCard from "../../../components/yahtzee/SelectionCard/SelectionCard";
import type { CpuDifficulty } from "../../../lib/yahtzee/yahtzee-cpu";
import styles from "./page.module.css";

type Screen = "choose" | "difficulty" | "solo" | "cpu";

export default function SinglePlayer() {
  const t = useTranslations("yahtzee.setup");
  const levels = useTranslations("yahtzee.cpu");
  const [screen, setScreen] = useState<Screen>("choose");
  const [difficulty, setDifficulty] = useState<CpuDifficulty>("easy");

  if (screen === "solo") return <SoloGame />;
  if (screen === "cpu") return <CpuGame difficulty={difficulty} onChangeDifficulty={() => setScreen("difficulty")} />;

  return (
    <main className={styles.page}>
      <section className={styles.card}>
        {screen === "difficulty" ? (
          <button type="button" className={styles.back} onClick={() => setScreen("choose")}>
            <FontAwesomeIcon icon={faArrowLeft} aria-hidden="true" /> {t("backOptions")}
          </button>
        ) : (
          <Link className={styles.back} href="/">
            <FontAwesomeIcon icon={faArrowLeft} aria-hidden="true" /> {t("backHome")}
          </Link>
        )}
        {screen === "choose" ? (
          <>
            <p className={styles.eyebrow}>{t("chooseEyebrow")}</p>
            <h1>{t("chooseTitle")}<br /><em>{t("chooseTitleEmphasis")}</em></h1>
            <p className={styles.intro}>{t("chooseIntro")}</p>
            <div className={styles.choices} aria-label={t("chooseLabel")}>
              <SelectionCard number="01" title={t("solo")} description={t("soloDescription")} onClick={() => setScreen("solo")} />
              <SelectionCard number="02" title={t("cpu")} description={t("cpuDescription")} onClick={() => setScreen("difficulty")} />
            </div>
          </>
        ) : (
          <>
            <p className={styles.eyebrow}>{t("difficultyEyebrow")}</p>
            <h1>{t("difficultyTitle")}<br /><em>{t("difficultyTitleEmphasis")}</em></h1>
            <p className={styles.intro}>{t("difficultyIntro")}</p>
            <div className={`${styles.choices} ${styles.difficulties}`} aria-label={t("difficultyLabel")}>
              {(["easy", "medium", "hard"] as const).map((level, index) => (
                <SelectionCard key={level} number={`0${index + 1}`} title={levels(level)} description={t(`${level}Description`)}
                  onClick={() => { setDifficulty(level); setScreen("cpu"); }} />
              ))}
            </div>
          </>
        )}
      </section>
    </main>
  );
}
