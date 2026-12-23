"use client";

import { useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faRightFromBracket, faRotateRight } from "@fortawesome/free-solid-svg-icons";
import { getOutcome, type Game, type Player } from "../../../lib/connect-4/connect4";
import AudioSettings from "../../shared/AudioSettings/AudioSettings";
import useGameAudio from "../hooks/useGameAudio";
import Brand from "../../shared/Brand/Brand";
import Button from "../../shared/Button/Button";
import Dialog from "../../shared/Dialog/Dialog";
import GameBoard from "../GameBoard/GameBoard";
import GameResult from "../../shared/GameResult/GameResult";
import RoomCode from "../../shared/RoomCode/RoomCode";
import PlayerCard from "../PlayerCard/PlayerCard";
import styles from "./GamePanel.module.css";

type PendingAction = "new-game" | "leave";

type Props = {
  eyebrow: string;
  title: ReactNode;
  status: string;
  game: Game;
  names: [string, string];
  you: Player;
  disabled: boolean;
  confirmLeave?: boolean;
  inviteCode?: string;
  headerActions?: ReactNode;
  side?: ReactNode;
  children?: ReactNode;
  onMove: (column: number) => void;
  onNewGame?: () => void;
  onLeave?: () => void;
  className?: string;
};

export default function GamePanel({
  eyebrow, title, status, game, names, you, disabled, confirmLeave = false, inviteCode, headerActions, side, children, onMove, onNewGame, onLeave, className = "",
}: Props) {
  const t = useTranslations("connect4.panel");
  const gameText = useTranslations("connect4");
  const router = useRouter();
  const [pending, setPending] = useState<PendingAction | null>(null);
  const outcome = getOutcome(game, you);
  const { preferences, updateVolume } = useGameAudio(game);
  const inProgress = game.lastMove !== null && outcome === null;

  function perform(action: PendingAction) {
    if (action === "new-game") onNewGame?.();
    else if (onLeave) onLeave();
    else router.push("/");
  }

  function request(action: PendingAction) {
    if (action === "new-game" ? inProgress : inProgress || confirmLeave) setPending(action);
    else perform(action);
  }

  return (
    <main className={`${styles.page} ${className}`}>
      <div className={styles.shell}>
        <header className={styles.header}>
          <Brand name={gameText("brandName")} caption={gameText("caption")} logoSrc="/images/connect-4/logo.svg" />
          <div className={styles.actions}>
            {headerActions}
            {onNewGame && <Button variant="secondary" onClick={() => request("new-game")}><FontAwesomeIcon icon={faRotateRight} aria-hidden="true" /> <span className={styles.label}>{t("newGame")}</span></Button>}
            <Button variant="secondary" onClick={() => request("leave")}><FontAwesomeIcon icon={faRightFromBracket} aria-hidden="true" /> <span className={styles.label}>{t("leave")}</span></Button>
            <AudioSettings gameName={gameText("name")} gameCaption={gameText("caption")} logoSrc="/images/connect-4/logo.svg"
              musicVolume={preferences.musicVolume} effectsVolume={preferences.effectsVolume}
              onMusicVolumeChange={(volume) => updateVolume("music", volume)}
              onEffectsVolumeChange={(volume) => updateVolume("effects", volume)}
              onToggleMusicMute={() => updateVolume("music", preferences.musicVolume === 0 ? preferences.lastMusicVolume : 0)}
              onToggleEffectsMute={() => updateVolume("effects", preferences.effectsVolume === 0 ? preferences.lastEffectsVolume : 0)} />
          </div>
        </header>
        <div className={styles.heading}>
          <p className={styles.eyebrow}>{eyebrow}</p>
          <h1>{title}</h1>
        </div>
        <div className={`${styles.layout} ${side ? "" : styles.single}`}>
          <section className={styles.card} aria-label={t("gameLabel")}>
            <div className={styles.players}>
              <PlayerCard color={1} name={names[0]} isYou={you === 1} active={game.turn === 1 && !outcome} />
              <span className={styles.versus}>{t("versus")}</span>
              <PlayerCard color={2} name={names[1]} isYou={you === 2} active={game.turn === 2 && !outcome} />
            </div>
            <p className={styles.status} aria-live="polite">{status}</p>
            {inviteCode && <RoomCode code={inviteCode} className={styles.roomCode} />}
            <div className={styles.boardContainer}>
              <GameBoard game={game} disabled={disabled || outcome !== null} onMove={onMove} />
              {outcome && <GameResult outcome={outcome} />}
            </div>
            {children}
          </section>
          {side}
        </div>
      </div>
      <Dialog
        open={pending !== null}
        title={t(pending === "leave" ? "leaveTitle" : "newGameTitle")}
        description={t(pending === "leave" && confirmLeave ? "leaveDescription" : "newGameDescription")}
        onClose={() => setPending(null)}
        actions={
          <>
            <button type="button" onClick={() => setPending(null)}>{t("cancel")}</button>
            <button
              type="button"
              data-variant="primary"
              onClick={() => {
                const action = pending;
                setPending(null);
                if (action) perform(action);
              }}
            >
              {t(pending === "leave" ? "confirmLeave" : "confirmNew")}
            </button>
          </>
        }
      />
    </main>
  );
}
