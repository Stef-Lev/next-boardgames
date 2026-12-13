import type { ReactNode } from "react";
import styles from "./Typography.module.css";

export function Heading({ level = 2, children, className = "" }: { level?: 1 | 2 | 3 | 4; children: ReactNode; className?: string }) {
  const Tag = `h${level}` as const;
  return <Tag className={`${styles.heading} ${className}`}>{children}</Tag>;
}

export function Text({ variant = "body", children, className = "" }: { variant?: "body" | "caption" | "eyebrow"; children: ReactNode; className?: string }) {
  return <p className={`${styles.text} ${styles[variant]} ${className}`}>{children}</p>;
}
