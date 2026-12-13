"use client";

import { useEffect, useRef, useState } from "react";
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

const labels: Record<Category, string> = {
  one: "Ones",
  two: "Twos",
  three: "Threes",
  four: "Fours",
  five: "Fives",
  six: "Sixes",
  threeOAK: "Three of a kind",
  fourOAK: "Four of a kind",
  fullHouse: "Full house",
  smallS: "Small straight",
  largeS: "Large straight",
  yahtzee: "Yahtzee",
  chance: "Chance",
};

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
        aria-label={`Score ${categoryLabel} for ${playerLabel}: ${preview} points`}
        onClick={onSelect}
      >
        {preview}
      </button>
    );
  }

  return <span className={scoreClass} aria-label={`${categoryLabel}: not scored`}>–</span>;
}

function SummaryCell({ value, label, isOwnPlayer }: { value: number | null; label: string; isOwnPlayer: boolean }) {
  const scoreClass = isOwnPlayer
    ? styles.scoreValue
    : `${styles.scoreValue} ${styles.opponentScore}`;

  return (
    <span className={scoreClass} aria-label={value === null ? `${label}: unavailable` : `${label}: ${value}`}>
      {value ?? "–"}
    </span>
  );
}

export default function MultiplayerScoreTable({
  ownPlayer, opponent, opponentLabel = "Opponent", options, onScore, className = "",
}: Props) {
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
        categoryLabel={labels[category]}
        playerLabel={isOwnPlayer ? "you" : opponentLabel.toLowerCase()}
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
      <section className={styles.section} aria-label={`${section} section`}>
        <table className={styles.table} aria-label={`${section} section scores`}>
          <colgroup>
            <col className={styles.categoryColumn} />
            <col className={styles.playerColumn} />
            <col className={styles.playerColumn} />
          </colgroup>
          <thead>
            <tr>
              <th scope="col"><span className={styles.visuallyHidden}>Category</span></th>
              <th scope="col">You</th>
              <th scope="col"><span className={styles.visuallyHidden}>{opponentLabel}</span></th>
            </tr>
          </thead>
          <tbody>
            {categories.map((category) => (
              <tr key={category}>
                <th scope="row" className={styles.categoryCell}>
                  <span className={styles.visuallyHidden}>{labels[category]}</span>
                  <span className={styles.categoryText} aria-hidden="true">{labels[category]}</span>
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
                <td><SummaryCell value={ownValue} label={`${label} for you`} isOwnPlayer /></td>
                <td><SummaryCell value={opponentValue} label={`${label} for ${opponentLabel.toLowerCase()}`} isOwnPlayer={false} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    );
  }

  return (
    <div className={`${styles.comparison} ${className}`} role="group" aria-label="Score comparison">
      {renderSection("UPPER", upperCategories, [
        { label: "Sum", icon: "sum", ownValue: ownTotals.upper, opponentValue: opponentTotals?.upper ?? null },
        { label: "Bonus (63+)", icon: "bonus", ownValue: ownTotals.bonus, opponentValue: opponentTotals?.bonus ?? null },
      ])}
      {renderSection("LOWER", lowerCategories, [
        { label: "Yahtzee bonus", icon: "yahtzeeBonus", ownValue: ownPlayer.game.yahtzeeBonus, opponentValue: opponent?.game.yahtzeeBonus ?? null },
      ])}
    </div>
  );
}
