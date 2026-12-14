import Link from "next/link";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faArrowLeft } from "@fortawesome/free-solid-svg-icons";
import styles from "./PageCard.module.css";

type Props = {
  eyebrow: string;
  title: ReactNode;
  intro: string;
  children: ReactNode;
  backHref?: string;
  backLabel?: string;
  className?: string;
};

export default function PageCard({ eyebrow, title, intro, children, backHref = "/", backLabel, className = "" }: Props) {
  const t = useTranslations("shared.pageCard");
  return (
    <main className={`${styles.page} ${className}`}>
      <section className={styles.card}>
        <Link className={styles.back} href={backHref}><FontAwesomeIcon icon={faArrowLeft} aria-hidden="true" /> {backLabel ?? t("back")}</Link>
        <p className={styles.eyebrow}>{eyebrow}</p>
        <h1 className={styles.title}>{title}</h1>
        <p className={styles.intro}>{intro}</p>
        {children}
      </section>
    </main>
  );
}
