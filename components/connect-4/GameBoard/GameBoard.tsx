"use client";

import type { CSSProperties } from "react";
import { useTranslations } from "next-intl";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faChevronDown } from "@fortawesome/free-solid-svg-icons";
import { COLS, ROWS, type Game } from "../../../lib/connect-4/connect4";
import { discDropDuration } from "../../../lib/connect-4/disc-animation";
import Disc from "../Disc/Disc";
import styles from "./GameBoard.module.css";

type Props = { game: Game; disabled: boolean; onMove: (column: number) => void; className?: string };

export default function GameBoard({ game, disabled, onMove, className = "" }: Props) {
  const t = useTranslations("connect4.board");
  const full = (col: number) => game.board[0][col] !== 0;
  return (
    <div className={`${styles.wrap} ${className}`}>
      <div className={`${styles.grid} ${styles.columns}`}>
        {Array.from({ length: COLS }, (_, col) => (
          <button key={col} type="button" className={styles.columnButton} aria-label={t("drop", { column: col + 1 })} disabled={disabled || full(col)} onClick={() => onMove(col)}>
            <FontAwesomeIcon icon={faChevronDown} aria-hidden="true" />
          </button>
        ))}
      </div>
      <div className={`${styles.grid} ${styles.board}`} role="group" aria-label={t("label")}>
        {Array.from({ length: COLS }, (_, col) => (
          <div key={col} className={`${styles.column} ${disabled || full(col) ? "" : styles.playable}`}>
        {Array.from({ length: ROWS }, (_, row) => {
          const cell = game.board[row][col];
          const winning = game.winningCells.some((position) => position.row === row && position.col === col);
          const dropping = game.lastMove?.row === row && game.lastMove.col === col;
          return (
            <button
              type="button"
              key={`${row}-${col}`}
              className={`${styles.slot} ${winning ? styles.winning : ""}`}
              aria-label={t("cell", { row: row + 1, column: col + 1, state: t(cell === 1 ? "red" : cell === 2 ? "yellow" : "empty") })}
              disabled={disabled || full(col)}
              onClick={() => onMove(col)}
            >
              {cell !== 0 && <Disc color={cell} className={`${styles.piece} ${dropping ? styles.dropping : ""}`} style={dropping ? { "--drop-rows": row + 1, "--drop-duration": `${discDropDuration(row)}ms` } as CSSProperties : undefined} />}
            </button>
          );
        })}
          </div>
        ))}
      </div>
    </div>
  );
}
