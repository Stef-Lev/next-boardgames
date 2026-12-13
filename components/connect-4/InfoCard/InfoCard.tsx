import type { ReactNode } from "react";
import styles from "./InfoCard.module.css";

type Props = {
  eyebrow: string;
  title: string;
  children: ReactNode;
  className?: string;
};

export default function InfoCard({ eyebrow, title, children, className = "" }: Props) {
  return (
    <aside className={`${styles.card} ${className}`}>
      <p className={styles.eyebrow}>{eyebrow}</p>
      <h2>{title}</h2>
      {children}
    </aside>
  );
}
