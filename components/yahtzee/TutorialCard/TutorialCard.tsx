import type { ReactNode } from "react";
import styles from "./TutorialCard.module.css";

type Props = {
  aboveTitle: string;
  title: string;
  mode: "light" | "dark";
  children: ReactNode;
  className?: string;
};

export default function TutorialCard({ aboveTitle, title, mode, children, className = "" }: Props) {
  return (
    <section className={`${styles.card} ${mode === "dark" ? styles.dark : styles.light} ${className}`}>
      <p className={styles.aboveTitle}>{aboveTitle}</p>
      <h2>{title}</h2>
      {children}
    </section>
  );
}
