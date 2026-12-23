"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import styles from "./RoomCode.module.css";

type Props = {
  code: string;
  className?: string;
};

export default function RoomCode({ code, className = "" }: Props) {
  const t = useTranslations("shared.roomCode");
  const [result, setResult] = useState<{ code: string; status: "copied" | "error" } | null>(null);
  const status = result?.code === code ? result.status : null;

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(code);
      setResult({ code, status: "copied" });
    } catch {
      setResult({ code, status: "error" });
    }
  }

  return (
    <div className={`${styles.roomCode} ${className}`}>
      <span className={styles.label}>{t("label")}</span>
      <button className={styles.code} type="button" onClick={() => void copyCode()} aria-label={t("copy", { code })}>
        {code}
      </button>
      <span className={styles.message} role={status === "error" ? "alert" : "status"}>
        {status === "copied" ? t("copied") : status === "error" ? t("error") : t("share")}
      </span>
    </div>
  );
}
