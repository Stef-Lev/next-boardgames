import type { Player } from "../../../lib/connect-4/connect4";
import { useTranslations } from "next-intl";
import Disc from "../Disc/Disc";
import styles from "./PlayerCard.module.css";

type Props = {
  color: Player;
  name: string;
  isYou: boolean;
  active: boolean;
  className?: string;
};

export default function PlayerCard({ color, name, isYou, active, className = "" }: Props) {
  const t = useTranslations("connect4.player");
  const colorLabel = t(color === 1 ? "red" : "yellow");
  return (
    <div className={`${styles.player} ${active ? styles.active : ""} ${className}`}>
      <span className={styles.disc}><Disc color={color} /></span>
      <span className={styles.text}>
        <small>{isYou ? t("you", { color: colorLabel }) : colorLabel}</small>
        <strong>{name}</strong>
      </span>
    </div>
  );
}
