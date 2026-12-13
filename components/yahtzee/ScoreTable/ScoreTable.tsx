import ScoreItem from "../ScoreItem/ScoreItem";
import {
  upperCategories,
  lowerCategories,
  totals,
  type Category,
  type Game,
} from "../../../lib/yahtzee/yahtzee";
import styles from "./ScoreTable.module.css";

const labels: Record<Category, string> = {
  one: "Ones", two: "Twos", three: "Threes", four: "Fours", five: "Fives", six: "Sixes",
  threeOAK: "Three of a kind", fourOAK: "Four of a kind", fullHouse: "Full house",
  smallS: "Small straight", largeS: "Large straight", yahtzee: "Yahtzee", chance: "Chance",
};

type Props = {
  game: Game;
  options: Partial<Record<Category, number>>;
  onScore: (category: Category) => void;
  className?: string;
};

export default function ScoreTable({ game, options, onScore, className = "" }: Props) {
  const { upper, bonus, total } = totals(game);
  const item = (category: Category) => (
    <ScoreItem
      key={category}
      title={labels[category]}
      value={game.scores[category]}
      preview={options[category]}
      onSelect={options[category] !== undefined ? () => onScore(category) : undefined}
    />
  );

  return (
    <div className={`${styles.table} ${className}`} aria-label="Scorecard">
      <div className={styles.column} role="group" aria-label="Upper section">
        {upperCategories.map(item)}
        <ScoreItem title="Sum" value={upper} variant="sum" />
        <ScoreItem title="Bonus (63+)" value={bonus} variant="summary" />
      </div>
      <div className={styles.column} role="group" aria-label="Lower section">
        {lowerCategories.map(item)}
        <ScoreItem title="Yahtzee bonus" value={game.yahtzeeBonus} variant="summary" />
      </div>
      <ScoreItem title="Total score" value={total} variant="total" />
    </div>
  );
}
