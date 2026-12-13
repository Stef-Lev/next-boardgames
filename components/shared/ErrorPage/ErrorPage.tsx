import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { faDice } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { Heading, Text } from "../Typography/Typography";
import styles from "./ErrorPage.module.css";

type Props = {
  code: string | number;
  title: string;
  description: string;
  actions?: ReactNode;
  className?: string;
};

export default function ErrorPage({ code, title, description, actions, className = "" }: Props) {
  const t = useTranslations("shared.error");
  return (
    <main className={`${styles.page} ${className}`}>
      <section className={styles.card}>
        <div className={styles.illustration} aria-hidden="true">
          <span>{code}</span>
          <FontAwesomeIcon icon={faDice} />
        </div>
        <div className={styles.content}>
          <Text variant="eyebrow" className={styles.eyebrow}>{t("code", { code })}</Text>
          <Heading level={1} className={styles.title}>{title}</Heading>
          <Text className={styles.description}>{description}</Text>
          {actions && <div className={styles.actions}>{actions}</div>}
        </div>
      </section>
    </main>
  );
}
