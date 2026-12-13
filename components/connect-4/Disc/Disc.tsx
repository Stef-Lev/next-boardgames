import type { CSSProperties } from "react";
import type { Player } from "../../../lib/connect-4/connect4";
import styles from "./Disc.module.css";

type Props = {
  color: Player;
  className?: string;
  style?: CSSProperties;
};

export default function Disc({ color, className = "", style }: Props) {
  return <span className={`${styles.disc} ${color === 1 ? styles.red : styles.yellow} ${className}`} style={style} aria-hidden="true" />;
}
