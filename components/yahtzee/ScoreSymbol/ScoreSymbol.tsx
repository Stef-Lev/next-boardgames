import type { Category } from "../../../lib/yahtzee/yahtzee";
import { useTranslations } from "next-intl";
import styles from "./ScoreSymbol.module.css";

export type SummaryIconKind = "sum" | "bonus" | "yahtzeeBonus";

type Props = (
  | { category: Category; summary?: never }
  | { category?: never; summary: SummaryIconKind }
) & { className?: string };

type DieValue = 1 | 2 | 3 | 4 | 5 | 6;

const pipPositions: Record<DieValue, readonly [number, number][]> = {
  1: [[10, 10]],
  2: [[5, 5], [15, 15]],
  3: [[5, 5], [10, 10], [15, 15]],
  4: [[5, 5], [15, 5], [5, 15], [15, 15]],
  5: [[5, 5], [15, 5], [10, 10], [5, 15], [15, 15]],
  6: [[5, 5], [15, 5], [5, 10], [15, 10], [5, 15], [15, 15]],
};

const upperFaces: Partial<Record<Category, DieValue>> = {
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
};

export default function ScoreSymbol(props: Props) {
  if (props.summary !== undefined) return <SummarySymbol kind={props.summary} className={props.className} />;
  return <CategorySymbol category={props.category} className={props.className} />;
}

function CategorySymbol({ category, className = "" }: { category: Category; className?: string }) {
  const t = useTranslations("yahtzee.symbols");
  const face = upperFaces[category];
  const tileText: Partial<Record<Category, { value: string; size: number }>> = {
    threeOAK: { value: "3×", size: 9 },
    fourOAK: { value: "4×", size: 9 },
    smallS: { value: t("smallS"), size: 7 },
    largeS: { value: t("largeS"), size: 7 },
    yahtzee: { value: t("yahtzee"), size: 11 },
    chance: { value: "?", size: 13 },
  };
  const text = tileText[category];

  return (
    <svg className={`${styles.symbol} ${className}`} viewBox="0 0 24 24">
      <rect x="1.5" y="1.5" width="21" height="21" rx="3.5" fill="none" stroke="currentColor" strokeWidth="2" />
      {face !== undefined && pipPositions[face].map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x + 2} cy={y + 2} r="1.35" fill="currentColor" />
      ))}
      {category === "fullHouse" && (
        <path d="M6 12 12 7l6 5M8 11.5v5.5h8v-5.5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
      )}
      {text && (
        <text
          x="12"
          y="15.5"
          fill="currentColor"
          fontSize={text.size}
          fontWeight="800"
          textAnchor="middle"
        >
          {text.value}
        </text>
      )}
    </svg>
  );
}

function SummarySymbol({ kind, className = "" }: { kind: SummaryIconKind; className?: string }) {
  return (
    <svg className={`${styles.symbol} ${className}`} viewBox="0 0 24 24">
      <rect x="1.5" y="1.5" width="21" height="21" rx="3.5" fill="none" stroke="currentColor" strokeWidth="2" />
      {kind === "sum" && (
        <path d="M12 7v10M7 12h10" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
      )}
      {kind === "bonus" && (
        <text x="12" y="15" fill="currentColor" fontSize="6.5" fontWeight="800" textAnchor="middle">63+</text>
      )}
      {kind === "yahtzeeBonus" && (
        <>
          <path d="M5 15.5c1.1-2.7.3-4.8-.7-6.7 3 .3 5.2 1.9 7.1 3.2l.6-5 .6 5c1.9-1.3 4.1-2.9 7.1-3.2-1 1.9-1.8 4-.7 6.7z" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M5 16h14" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
          <circle cx="4.3" cy="8.5" r="1.2" fill="currentColor" />
          <circle cx="12" cy="6.5" r="1.2" fill="currentColor" />
          <circle cx="19.7" cy="8.5" r="1.2" fill="currentColor" />
        </>
      )}
    </svg>
  );
}
