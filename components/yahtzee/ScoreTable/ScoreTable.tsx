import ScoreItem from "../ScoreItem/ScoreItem";
import { useTranslations } from "next-intl";
import {
  upperCategories,
  lowerCategories,
  totals,
  type Category,
  type Game,
} from "../../../lib/yahtzee/yahtzee";
import styles from "./ScoreTable.module.css";

type Props = {
  game: Game;
  options: Partial<Record<Category, number>>;
  onScore: (category: Category) => void;
  className?: string;
};

export default function ScoreTable({ game, options, onScore, className = "" }: Props) {
  const t = useTranslations("yahtzee.scores");
  const board = useTranslations("yahtzee.board");
  const { upper, bonus, total } = totals(game);
  const item = (category: Category) => (
    <ScoreItem
      key={category}
      title={t(category)}
      value={game.scores[category]}
      preview={options[category]}
      onSelect={options[category] !== undefined ? () => onScore(category) : undefined}
    />
  );

  return (
    <div className={`${styles.table} ${className}`} aria-label={board("scorecard")}>
      <div className={styles.column} role="group" aria-label={t("upper")}>
        {upperCategories.map(item)}
        <ScoreItem title={t("sum")} value={upper} variant="sum" />
        <ScoreItem title={t("bonus")} value={bonus} variant="summary" />
      </div>
      <div className={styles.column} role="group" aria-label={t("lower")}>
        {lowerCategories.map(item)}
        <ScoreItem title={t("yahtzeeBonus")} value={game.yahtzeeBonus} variant="summary" />
      </div>
      <ScoreItem title={t("total")} value={total} variant="total" />
    </div>
  );
}
