"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useState, type FormEvent, type ReactNode } from "react";
import { faArrowLeft } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import Stepper from "../../yahtzee/Stepper/Stepper";
import styles from "./MultiplayerSetup.module.css";

type Props = {
  name: string;
  onNameChange: (name: string) => void;
  code: string;
  onCodeChange: (code: string) => void;
  codeLength: number;
  colorPicker?: ReactNode;
  connected: boolean;
  busy: boolean;
  status?: string;
  error?: string;
  onlineError?: string;
  onlinePlayers: ReactNode;
  canLeaveOnline: boolean;
  onFindPlayers: () => Promise<boolean>;
  onLeaveOnline: () => Promise<boolean>;
  onCreate: () => void;
  onJoin: () => void;
};

export default function MultiplayerSetup({
  name, onNameChange, code, onCodeChange, codeLength, colorPicker, connected, busy,
  status, error, onlineError, onlinePlayers, canLeaveOnline, onFindPlayers, onLeaveOnline, onCreate, onJoin,
}: Props) {
  const t = useTranslations("shared.multiplayerSetup");
  const steps = [
    { id: "profile", label: t("profile") },
    { id: "choices", label: t("play") },
    { id: "players", label: t("players") },
  ];
  const [stage, setStage] = useState<"profile" | "choices" | "friend" | "online">("profile");
  const [transitioning, setTransitioning] = useState(false);

  function continueProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!name.trim()) return;
    onNameChange(name.trim());
    setStage(code.trim() ? "friend" : "choices");
  }

  async function findPlayers() {
    setTransitioning(true);
    try {
      if (await onFindPlayers()) setStage("online");
    } finally {
      setTransitioning(false);
    }
  }

  async function leaveOnline() {
    setTransitioning(true);
    try {
      if (await onLeaveOnline()) setStage("choices");
    } finally {
      setTransitioning(false);
    }
  }

  return (
    <main className={styles.lobby}>
      <section className={styles.card}>
        <Link className={styles.back} href="/"><FontAwesomeIcon icon={faArrowLeft} aria-hidden="true" />{t("back")}</Link>
        <p className={styles.eyebrow}>{t("eyebrow")}</p>
        <Stepper steps={steps} currentStep={stage === "online" ? "players" : stage === "profile" ? "profile" : "choices"} ariaLabel={t("progress")} />
        {stage === "profile" && <>
          <h1>{t("profileTitle")}</h1>
          <p className={styles.description}>{t("profileDescription")}</p>
          <form onSubmit={continueProfile} className={styles.form}>
            <div className={styles.field}>
              <label htmlFor="multiplayer-name">{t("nickname")}</label>
              <input id="multiplayer-name" value={name} onChange={(event) => onNameChange(event.target.value)} maxLength={20} autoComplete="nickname" required placeholder={t("nicknamePlaceholder")} />
            </div>
            {colorPicker && <div className={styles.colorField}>{colorPicker}</div>}
            {colorPicker && <p className={styles.hint}>{t("colorHint")}</p>}
            <button type="submit" disabled={!name.trim()}>{t("continue")}</button>
          </form>
        </>}
        {stage === "choices" && <>
          <h1>{t("welcome", { name })}</h1>
          <p className={styles.description}>{t("choicesDescription")}</p>
          <div className={styles.choices}>
            <button type="button" onClick={() => setStage("friend")}><strong>{t("friend")}</strong><span>{t("friendHint")}</span></button>
            <button type="button" disabled={!connected || busy || transitioning} onClick={() => void findPlayers()}><strong>{t("online")}</strong><span>{t("onlineHint")}</span></button>
          </div>
          <button type="button" className={styles.textButton} onClick={() => setStage("profile")}>{t("editProfile")}</button>
        </>}
        {stage === "friend" && <>
          <button type="button" className={styles.textButton} onClick={() => setStage("choices")}><FontAwesomeIcon icon={faArrowLeft} aria-hidden="true" />{t("gameOptions")}</button>
          <h1>{t("friend")}</h1>
          <p className={styles.description}>{t("friendDescription")}</p>
          <div className={styles.friendControls}>
            {colorPicker && <p className={styles.hint}>{t("otherColor")}</p>}
            <button className={styles.primary} type="button" disabled={!connected || busy} onClick={onCreate}>{t("create")}</button>
            <div className={styles.divider}>{t("joinDivider")}</div>
            <div className={styles.joinRow}>
              <input aria-label={t("roomCode")} maxLength={codeLength} value={code} onChange={(event) => onCodeChange(event.target.value)} placeholder={t("roomCodePlaceholder")} />
              <button className={styles.primary} type="button" disabled={!connected || busy || !code.trim()} onClick={onJoin}>{t("join")}</button>
            </div>
          </div>
        </>}
        {stage === "online" && <>
          <button type="button" className={styles.textButton} disabled={!canLeaveOnline || transitioning} onClick={() => void leaveOnline()}><FontAwesomeIcon icon={faArrowLeft} aria-hidden="true" />{t("gameOptions")}</button>
          {onlinePlayers}
        </>}
        <p className={styles.connection} aria-live="polite">{status ?? (connected ? t("ready") : t("connecting"))}</p>
        {stage !== "online" && onlineError && <p className={styles.error} role="alert">{onlineError}</p>}
        {error && <p className={styles.error} role="alert">{error}</p>}
      </section>
    </main>
  );
}
