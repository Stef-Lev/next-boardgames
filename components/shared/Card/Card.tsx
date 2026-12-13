import type { ComponentPropsWithoutRef } from "react";
import styles from "./Card.module.css";

type Props = ComponentPropsWithoutRef<"div"> & { variant?: "dark" | "light" };

export default function Card({ variant = "dark", className = "", ...props }: Props) {
  return <div {...props} className={`${styles.card} ${styles[variant]} ${className}`} />;
}
