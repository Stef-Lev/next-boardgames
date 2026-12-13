import Link from "next/link";
import styles from "./LinkCard.module.css";

type Props = {
  href: string;
  mode: "light" | "dark";
  aboveTitle: string;
  title: string;
  subtitle: string;
  orderNumber: string;
};

export default function LinkCard({ href, mode, aboveTitle, title, subtitle, orderNumber }: Props) {
  return (
    <Link className={`${styles.card} ${mode === "light" ? styles.light : ""}`} href={href}>
      <span className={styles.orderNumber} aria-hidden="true">{orderNumber}</span>
      <span className={styles.content}>
        <span className={styles.aboveTitle}>{aboveTitle}</span>
        <strong>{title}</strong>
        <span className={styles.subtitle}>{subtitle}</span>
      </span>
    </Link>
  );
}
