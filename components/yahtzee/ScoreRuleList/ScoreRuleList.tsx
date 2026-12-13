import ScoreSymbol, { type SummaryIconKind } from "../ScoreSymbol/ScoreSymbol";
import type { Category } from "../../../lib/yahtzee/yahtzee";
import styles from "./ScoreRuleList.module.css";

type CategoryRule = {
  category: Category;
  label: string;
  explanation: string;
};

type SummaryRule = {
  icon: SummaryIconKind;
  label: string;
  explanation: string;
};

type Props = {
  items: readonly (CategoryRule | SummaryRule)[];
  className?: string;
};

export default function ScoreRuleList({ items, className = "" }: Props) {
  return (
    <ul className={`${styles.list} ${className}`}>
      {items.map((item) => {
        const key = "category" in item ? item.category : item.icon;
        const symbol = "category" in item
          ? <ScoreSymbol category={item.category} />
          : <ScoreSymbol summary={item.icon} />;

        return (
          <li key={key}>
            <span className={styles.symbol} aria-hidden="true">{symbol}</span>
            <strong>{item.label}</strong>
            <span>{item.explanation}</span>
          </li>
        );
      })}
    </ul>
  );
}
