import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import styles from "./GameResult.module.css";

type Props = ({ outcome: "win" | "lose" | "draw"; title?: never } |
  { title: string; outcome?: never }) & { children?: ReactNode; className?: string };

export default function GameResult({ outcome, title, children, className = "" }: Props) {
  const t = useTranslations("shared.result");
  return (
    <div role="status" aria-live="polite" className={`${styles.overlay} ${className}`}>
      <div className={styles.card}>
        <h2>{outcome ? t(outcome) : title}</h2>
        {children}
      </div>
    </div>
  );
}
