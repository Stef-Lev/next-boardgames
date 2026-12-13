import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { isNewYahtzeeRoll, type Game } from "../../../lib/yahtzee/yahtzee";
import styles from "./YahtzeeCelebration.module.css";

export default function YahtzeeCelebration({ game, className }: { game: Game; className?: string }) {
  const t = useTranslations("yahtzee.celebration");
  const previous = useRef(game);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [celebration, setCelebration] = useState(0);

  useEffect(() => {
    if (isNewYahtzeeRoll(previous.current, game)) {
      if (timer.current !== null) clearTimeout(timer.current);
      timer.current = setTimeout(() => setCelebration((count) => count + 1), 0);
    }
    previous.current = game;
  }, [game]);

  useEffect(() => () => {
    if (timer.current !== null) clearTimeout(timer.current);
  }, []);

  return (
    <div className={className} role="status" aria-live="polite">
      {celebration > 0 && (
        <div
          key={celebration}
          className={styles.overlay}
          onAnimationEnd={(event) => {
            if (event.target === event.currentTarget) setCelebration(0);
          }}
        >
          <div className={styles.message}>
            <span className={styles.sparkles} aria-hidden="true">✦ &nbsp; ✧ &nbsp; ✦</span>
            <strong>{t("title")}</strong>
            <span className={styles.subtitle}>{t("subtitle")}</span>
          </div>
        </div>
      )}
    </div>
  );
}
