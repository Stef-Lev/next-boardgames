"use client";

import type { Board, Position } from "../../../lib/othello/othello";
import { useTranslations } from "next-intl";
import styles from "./OthelloBoard.module.css";

type Props = {
  board: Board;
  moves: Position[];
  disabled?: boolean;
  lastMove?: Position | null;
  onMove: (position: Position) => void;
  className?: string;
};

export default function OthelloBoard({ board, moves, disabled = false, lastMove, onMove, className = "" }: Props) {
  const t = useTranslations("othello.board");
  const moveKeys = new Set(moves.map(({ row, col }) => `${row},${col}`));

  return (
    <div className={`${styles.board} ${className}`} role="grid" aria-label={t("label")}>
      {board.map((line, row) =>
        line.map((cell, col) => {
          const key = `${row},${col}`;
          const isMove = moveKeys.has(key);
          const isLast = lastMove?.row === row && lastMove.col === col;
          return (
            <button
              key={key}
              type="button"
              role="gridcell"
              className={`${styles.cell} ${isMove && !disabled ? styles.legal : ""} ${isLast ? styles.last : ""}`}
              onClick={() => onMove({ row, col })}
              disabled={disabled || !isMove}
              aria-label={t("cell", { row: row + 1, column: col + 1, state: t(cell ? cell === 1 ? "black" : "white" : isMove ? "legal" : "empty") })}
            >
              {cell !== 0 && <span className={`${styles.disc} ${cell === 1 ? styles.black : styles.white}`} />}
              {cell === 0 && isMove && !disabled && <span className={styles.hint} />}
            </button>
          );
        }),
      )}
    </div>
  );
}
