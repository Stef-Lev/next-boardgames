import Link from "next/link";
import { faArrowRight, type IconDefinition } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import styles from "./LinkCard.module.css";

type Props = {
  href: string;
  mode: "light" | "dark";
  aboveTitle: string;
  title: string;
  subtitle: string;
  className?: string;
} & ({ orderNumber: string; icon?: never } | { icon: IconDefinition; orderNumber?: never });

export default function LinkCard({ href, mode, aboveTitle, title, subtitle, orderNumber, icon, className = "" }: Props) {
  return (
    <Link className={`${styles.card} ${mode === "light" ? styles.light : ""} ${className}`} href={href}>
      <span className={styles.orderNumber} aria-hidden="true">
        {icon ? <FontAwesomeIcon icon={icon} /> : orderNumber}
      </span>
      <span className={styles.content}>
        <span className={styles.aboveTitle}>{aboveTitle}</span>
        <strong>{title}</strong>
        <span className={styles.subtitle}>{subtitle}</span>
      </span>
      {icon && <FontAwesomeIcon className={styles.arrow} icon={faArrowRight} aria-hidden="true" />}
    </Link>
  );
}
