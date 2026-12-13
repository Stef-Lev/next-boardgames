import type { Player } from "../../../lib/connect-4/connect4";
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
  return (
    <div className={`${styles.player} ${active ? styles.active : ""} ${className}`}>
      <span className={styles.disc}><Disc color={color} /></span>
      <span className={styles.text}>
        <small>{color === 1 ? "RED" : "YELLOW"}{isYou ? " · YOU" : ""}</small>
        <strong>{name}</strong>
      </span>
    </div>
  );
}
