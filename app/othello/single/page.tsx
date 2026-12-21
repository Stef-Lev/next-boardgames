"use client";

import { useEffect, useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import Button from "../../../components/shared/Button/Button";
import ColorPicker from "../../../components/shared/ColorPicker/ColorPicker";
import PageCard from "../../../components/shared/PageCard/PageCard";
import SelectionCard from "../../../components/yahtzee/SelectionCard/SelectionCard";
import GamePanel from "../../../components/othello/GamePanel/GamePanel";
import { chooseCpuMove, createBoard, legalMoves, nextPlayer, playMove, score, type Board, type CpuDifficulty, type Player, type Position } from "../../../lib/othello/othello";
import styles from "./page.module.css";

export default function SinglePlayerPage() {
  const t = useTranslations("othello.single");
  const colors = useTranslations("othello.examples");
  const picker = useTranslations("shared.colorPicker");
  const [difficulty, setDifficulty] = useState<CpuDifficulty>("medium");
  const [started, setStarted] = useState(false);
  const [humanColor, setHumanColor] = useState<Player>(1);
  const [board, setBoard] = useState<Board>(createBoard);
  const [turn, setTurn] = useState<Player | null>(1);
  const [lastMove, setLastMove] = useState<Position | null>(null);
  const moves = useMemo(() => turn ? legalMoves(board, turn) : [], [board, turn]);
  const cpuColor: Player = humanColor === 1 ? 2 : 1;
  const result = score(board);
  const humanScore = humanColor === 1 ? result.black : result.white;
  const cpuScore = humanColor === 1 ? result.white : result.black;
  const status = turn === null ? t(humanScore === cpuScore ? "tie" : humanScore > cpuScore ? "win" : "lose")
    : turn === humanColor ? t("yourTurn", { color: colors(humanColor === 1 ? "black" : "white") })
      : t("cpuThinking");

  useEffect(() => {
    if (!started || turn === null || turn === humanColor) return;
    const timer = window.setTimeout(() => {
      const move = chooseCpuMove(board, difficulty, cpuColor);
      if (move) {
        const next = playMove(board, cpuColor, move.row, move.col);
        setBoard(next);
        setLastMove(move);
        setTurn(nextPlayer(next, cpuColor));
      } else {
        setTurn(nextPlayer(board, cpuColor));
      }
    }, 550);
    return () => window.clearTimeout(timer);
  }, [board, cpuColor, difficulty, humanColor, started, turn]);

  function reset() {
    setBoard(createBoard());
    setTurn(1);
    setLastMove(null);
  }

  if (!started) {
    return (
      <PageCard eyebrow={t("eyebrow")} title={<>{t("title")}<br /><em>{t("titleEmphasis")}</em></>} intro={t("intro")}>
        <ColorPicker label={picker("label")} value={humanColor} onChange={setHumanColor} options={[
          { value: 1, name: colors("black"), hint: picker("first"), icon: <span className={`${styles.disc} ${styles.black}`} /> },
          { value: 2, name: colors("white"), hint: picker("second"), icon: <span className={`${styles.disc} ${styles.white}`} /> },
        ]} />
        <div className={styles.choices} aria-label={t("difficultyLabel")}>
          {(["easy", "medium", "hard"] as const).map((level, index) => (
            <SelectionCard key={level} number={`0${index + 1}`} title={t(level)} description={t(`${level}Description`)}
              selected={difficulty === level} className={difficulty === level ? styles.selected : ""} onClick={() => setDifficulty(level)} />
          ))}
        </div>
        <Button className={styles.startButton} onClick={() => { reset(); setStarted(true); }}>{t("start")}</Button>
      </PageCard>
    );
  }

  return <GamePanel board={board} turn={turn} moves={moves} blackName={humanColor === 1 ? t("you") : t("cpu")}
    whiteName={humanColor === 2 ? t("you") : t("cpu")} playerColor={humanColor} status={status}
    difficulty={difficulty} busy={turn !== humanColor} lastMove={lastMove}
    onDifficultyChange={() => { reset(); setStarted(false); }}
    onMove={(position) => {
      if (turn !== humanColor) return;
      const next = playMove(board, humanColor, position.row, position.col);
      setBoard(next);
      setLastMove(position);
      setTurn(nextPlayer(next, humanColor));
    }} onNewGame={reset} />;
}
