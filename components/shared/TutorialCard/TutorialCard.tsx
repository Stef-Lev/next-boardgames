import type { ReactNode } from "react";
import styles from "./TutorialCard.module.css";

type Props = {
  aboveTitle?: string;
  title: ReactNode;
  mode?: "light" | "dark";
  as?: "section" | "aside";
  children: ReactNode;
  className?: string;
};

export default function TutorialCard({ aboveTitle, title, mode = "dark", as: Element = "section", children, className = "" }: Props) {
  return (
    <Element className={`${styles.card} ${mode === "dark" ? styles.dark : styles.light} ${className}`}>
      {aboveTitle && <p className={styles.aboveTitle}>{aboveTitle}</p>}
      <h2 className={styles.title}>{title}</h2>
      {children}
    </Element>
  );
}
