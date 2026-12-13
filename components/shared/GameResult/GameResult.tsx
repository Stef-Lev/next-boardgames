import type { ReactNode } from "react";
import styles from "./GameResult.module.css";

type Props = ({ outcome: "win" | "lose" | "draw"; title?: never } |
  { title: string; outcome?: never }) & { children?: ReactNode; className?: string };

const labels = { win: "You win", lose: "You lose", draw: "Draw" };

export default function GameResult({ outcome, title, children, className = "" }: Props) {
  return (
    <div role="status" aria-live="polite" className={`${styles.overlay} ${className}`}>
      <div className={styles.card}>
        <h2>{outcome ? labels[outcome] : title}</h2>
        {children}
      </div>
    </div>
  );
}
