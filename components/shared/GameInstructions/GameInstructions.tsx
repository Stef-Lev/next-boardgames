"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useTranslations } from "next-intl";
import { faCircleInfo } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { lowerCategories, upperCategories } from "../../../lib/yahtzee/yahtzee";
import ScoreRuleList from "../../yahtzee/ScoreRuleList/ScoreRuleList";
import Dialog from "../Dialog/Dialog";
import StrategyTip from "../StrategyTip/StrategyTip";
import TutorialCard from "../TutorialCard/TutorialCard";
import styles from "./GameInstructions.module.css";

type Game = "yahtzee" | "othello" | "connect4" | "battleship";
type Props = { game: Game; name: string };

const turns = ["turn1", "turn2", "turn3", "turn4"] as const;
const tips = ["one", "two", "three", "four"] as const;
const summaries = ["sum", "bonus", "yahtzeeBonus"] as const;

function YahtzeeGuide() {
  const t = useTranslations("yahtzee.guide");
  const scores = useTranslations("yahtzee.scores");
  const upper = upperCategories.map((category) => ({ category, label: scores(category), explanation: t(`upper.${category}`) }));
  const lower = lowerCategories.map((category) => ({ category, label: scores(category), explanation: t(`lower.${category}`) }));
  const summary = summaries.map((icon) => ({
    icon, label: icon === "bonus" ? t("bonusLabel") : scores(icon), explanation: t(`summary.${icon}`),
  }));

  return <>
    <div className={styles.rulesGrid}>
      <TutorialCard aboveTitle={t("turnEyebrow")} title={t("turnTitle")} className={styles.turnCard}>
        <ol>{turns.map((key) => <li key={key}>{t(key)}</li>)}</ol>
      </TutorialCard>
      <TutorialCard aboveTitle={t("upperEyebrow")} title={t("upperTitle")} mode="light">
        <p className={styles.description}>{t("upperDescription")}</p>
        <ScoreRuleList items={upper} className={styles.scoreRules} />
      </TutorialCard>
      <TutorialCard aboveTitle={t("lowerEyebrow")} title={t("lowerTitle")} mode="light">
        <ScoreRuleList items={lower} className={styles.scoreRules} />
      </TutorialCard>
      <TutorialCard aboveTitle={t("summaryEyebrow")} title={t("summaryTitle")} mode="light">
        <ScoreRuleList items={summary} className={styles.scoreRules} />
        <div className={styles.callout}>
          <strong>{t("extraEyebrow")}</strong>
          <h3>{t("extraTitle")}</h3>
          <p>{t("extraDescription")}</p>
        </div>
      </TutorialCard>
    </div>
    <p className={styles.ending}>{t("ending")}</p>
  </>;
}

function StrategyGuide({ game }: { game: "othello" | "connect4" }) {
  const t = useTranslations(game === "othello" ? "othello.guide" : "connect4.guide");
  return <>
    <div className={styles.rulesGrid}>
      <TutorialCard aboveTitle={t("turnEyebrow")} title={t("turnTitle")} className={styles.turnCard}>
        <ol>{turns.map((key) => <li key={key}>{t(key)}</li>)}</ol>
      </TutorialCard>
      <TutorialCard aboveTitle={t("goalEyebrow")} title={t("goalTitle")} mode="light">
        <p className={styles.description}>{t("goalDescription")}</p>
        <div className={styles.callout}>
          <strong>{t("remember")}</strong>
          <p>{t("rememberDescription")}</p>
        </div>
      </TutorialCard>
    </div>
    <section className={styles.strategy} aria-labelledby={`${game}-strategy-title`}>
      <p className={styles.eyebrow}>{t("strategyEyebrow")}</p>
      <h2 id={`${game}-strategy-title`}>{t("strategyTitle")}</h2>
      <div className={styles.tipsGrid}>
        {tips.map((key, index) => <StrategyTip key={key} number={`0${index + 1}`}
          title={t(`tips.${key}.title`)} description={t(`tips.${key}.description`)} />)}
      </div>
    </section>
    <p className={styles.ending}>{t("ending")}</p>
  </>;
}

function BattleshipGuide() {
  const t = useTranslations("battleship.guide");
  return <div className={styles.battleship}>
    {(["setup", "shot", "win", "online"] as const).map((key) => (
      <section key={key}>
        <h2>{t(`${key}Title`)}</h2>
        <p>{t(key)}</p>
      </section>
    ))}
  </div>;
}

export default function GameInstructions({ game, name }: Props) {
  const home = useTranslations("shared.home");
  const guide = useTranslations(`${game}.guide`);
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const wasOpen = useRef(false);

  useEffect(() => {
    if (open) wasOpen.current = true;
    else if (wasOpen.current) {
      button.current?.focus();
      wasOpen.current = false;
    }
  }, [open]);

  return <>
    <button ref={button} className={styles.trigger} type="button" aria-label={home("howToPlayGame", { game: name })} onClick={() => setOpen(true)}>
      <FontAwesomeIcon icon={faCircleInfo} aria-hidden="true" />
      {home("howToPlay")}
    </button>
    {open && createPortal(
      <Dialog open title={home("howToPlayGame", { game: name })} description={guide("intro")} onClose={() => setOpen(false)} className={styles.dialog}>
        <div className={styles.content} tabIndex={0}>
          {game === "yahtzee" ? <YahtzeeGuide />
            : game === "battleship" ? <BattleshipGuide />
              : <StrategyGuide game={game} />}
        </div>
      </Dialog>,
      document.body,
    )}
  </>;
}
