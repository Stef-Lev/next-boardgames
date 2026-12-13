"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import {
  categories,
  lowerCategories,
  upperCategories,
  totals,
  type Category,
  type Game,
  type Scores,
} from "../../../lib/yahtzee/yahtzee";
import ScoreSymbol, { type SummaryIconKind } from "../ScoreSymbol/ScoreSymbol";
import styles from "./MultiplayerScoreTable.module.css";

type PlayerScore = { game: Game };

type Props = {
  ownPlayer: PlayerScore;
  opponent: PlayerScore | null;
  opponentLabel?: string;
  options: Partial<Record<Category, number>>;
  onScore: (category: Category) => void;
  className?: string;
};

type ScoreCellProps = {
  value: number | null;
  preview?: number;
  categoryLabel: string;
  playerLabel: string;
  isOwnPlayer: boolean;
  isFlashing?: boolean;
  onSelect?: () => void;
};

function ScoreCell({ value, preview, categoryLabel, playerLabel, isOwnPlayer, isFlashing, onSelect }: ScoreCellProps) {
  const t = useTranslations("yahtzee.scores");
  const scoreClass = isOwnPlayer
    ? styles.scoreValue
    : `${styles.scoreValue} ${styles.opponentScore}${isFlashing ? ` ${styles.flashOpponentScore}` : ""}`;

  if (value !== null) {
    return <span className={scoreClass}>{value}</span>;
  }

  if (preview !== undefined && onSelect) {
    return (
      <button
        className={`${scoreClass} ${styles.selectable}`}
        type="button"
        aria-label={t("scoreFor", { category: categoryLabel, player: playerLabel, points: preview })}
        onClick={onSelect}
      >
        {preview}
      </button>
    );
  }

  return <span className={scoreClass} aria-label={t("notScored", { category: categoryLabel })}>–</span>;
}

function SummaryCell({ value, label, isOwnPlayer }: { value: number | null; label: string; isOwnPlayer: boolean }) {
  const t = useTranslations("yahtzee.scores");
  const scoreClass = isOwnPlayer
    ? styles.scoreValue
    : `${styles.scoreValue} ${styles.opponentScore}`;

  return (
    <span className={scoreClass} aria-label={value === null ? t("unavailable", { label }) : t("value", { label, value })}>
      {value ?? "–"}
    </span>
  );
}

export default function MultiplayerScoreTable({
  ownPlayer, opponent, opponentLabel, options, onScore, className = "",
}: Props) {
  const t = useTranslations("yahtzee.scores");
  const otherLabel = opponentLabel ?? t("opponent");
  const [flashingCategory, setFlashingCategory] = useState<Category | null>(null);
  const previousOpponentScores = useRef<Scores | null>(null);
  const flashTimeout = useRef<number | null>(null);
  const opponentScores = opponent?.game.scores ?? null;
  const ownTotals = totals(ownPlayer.game);
  const opponentTotals = opponent ? totals(opponent.game) : null;

  useEffect(() => {
    if (!opponentScores) {
      previousOpponentScores.current = null;
      return;
    }

    const previousScores = previousOpponentScores.current;
    previousOpponentScores.current = opponentScores;
    if (!previousScores) return;

    const chosenCategory = categories.find(
      (category) => previousScores[category] === null && opponentScores[category] !== null,
    );
    if (!chosenCategory) return;

    setFlashingCategory(chosenCategory);
    if (flashTimeout.current !== null) window.clearTimeout(flashTimeout.current);
    flashTimeout.current = window.setTimeout(() => {
      setFlashingCategory((current) => current === chosenCategory ? null : current);
      flashTimeout.current = null;
    }, 1400);
  }, [opponentScores]);

  useEffect(() => () => {
    if (flashTimeout.current !== null) window.clearTimeout(flashTimeout.current);
  }, []);

  function renderScore(category: Category, game: Game | null, isOwnPlayer: boolean) {
    return (
      <ScoreCell
        value={game?.scores[category] ?? null}
        preview={isOwnPlayer ? options[category] : undefined}
        categoryLabel={t(category)}
        playerLabel={isOwnPlayer ? t("youLower") : otherLabel.toLowerCase()}
        isOwnPlayer={isOwnPlayer}
        isFlashing={!isOwnPlayer && category === flashingCategory}
        onSelect={isOwnPlayer && options[category] !== undefined ? () => onScore(category) : undefined}
      />
    );
  }

  function renderSection(
    section: string,
    categories: readonly Category[],
    summaries: { label: string; icon: SummaryIconKind; ownValue: number; opponentValue: number | null }[],
  ) {
    return (
      <section className={styles.section} aria-label={t("section", { section })}>
        <table className={styles.table} aria-label={t("sectionScores", { section })}>
          <colgroup>
            <col className={styles.categoryColumn} />
            <col className={styles.playerColumn} />
            <col className={styles.playerColumn} />
          </colgroup>
          <thead>
            <tr>
              <th scope="col"><span className={styles.visuallyHidden}>{t("category")}</span></th>
              <th scope="col">{t("you")}</th>
              <th scope="col"><span className={styles.visuallyHidden}>{otherLabel}</span></th>
            </tr>
          </thead>
          <tbody>
            {categories.map((category) => (
              <tr key={category}>
                <th scope="row" className={styles.categoryCell}>
                  <span className={styles.visuallyHidden}>{t(category)}</span>
                  <span className={styles.categoryText} aria-hidden="true">{t(category)}</span>
                  <span className={styles.categoryIcon} aria-hidden="true"><ScoreSymbol category={category} /></span>
                </th>
                <td>{renderScore(category, ownPlayer.game, true)}</td>
                <td>{renderScore(category, opponent?.game ?? null, false)}</td>
              </tr>
            ))}
            {summaries.map(({ label, icon, ownValue, opponentValue }) => (
              <tr className={styles.summaryRow} key={label}>
                <th scope="row" className={styles.categoryCell}>
                  <span className={styles.visuallyHidden}>{label}</span>
                  <span className={styles.categoryText} aria-hidden="true">{label}</span>
                  <span className={styles.categoryIcon} aria-hidden="true"><ScoreSymbol summary={icon} /></span>
                </th>
                <td><SummaryCell value={ownValue} label={t("forPlayer", { label, player: t("youLower") })} isOwnPlayer /></td>
                <td><SummaryCell value={opponentValue} label={t("forPlayer", { label, player: otherLabel.toLowerCase() })} isOwnPlayer={false} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    );
  }

  return (
    <div className={`${styles.comparison} ${className}`} role="group" aria-label={t("comparison")}>
      {renderSection(t("upperShort"), upperCategories, [
        { label: t("sum"), icon: "sum", ownValue: ownTotals.upper, opponentValue: opponentTotals?.upper ?? null },
        { label: t("bonus"), icon: "bonus", ownValue: ownTotals.bonus, opponentValue: opponentTotals?.bonus ?? null },
      ])}
      {renderSection(t("lowerShort"), lowerCategories, [
        { label: t("yahtzeeBonus"), icon: "yahtzeeBonus", ownValue: ownPlayer.game.yahtzeeBonus, opponentValue: opponent?.game.yahtzeeBonus ?? null },
      ])}
    </div>
  );
}
