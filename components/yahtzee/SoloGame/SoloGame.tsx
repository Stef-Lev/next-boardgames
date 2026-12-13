"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import Dialog from "../../shared/Dialog/Dialog";
import GameBoard from "../GameBoard/GameBoard";
import { categories, isGameOver, newGame, roll, score, toggleHold, type Face } from "../../../lib/yahtzee/yahtzee";
import styles from "./SoloGame.module.css";

const faces: Face[] = [1, 2, 3, 4, 5, 6];

export default function SoloGame({ className = "" }: { className?: string }) {
  const t = useTranslations("yahtzee.solo");
  const text = useTranslations("yahtzee.instructions");
  const [game, setGame] = useState(newGame);
  const [confirmReset, setConfirmReset] = useState(false);
  const finished = isGameOver(game);
  const instructions = finished
    ? ""
    : game.rollsLeft === 3
      ? text("start")
      : game.rollsLeft === 0
        ? text("choose")
        : text("hold");

  function startNewGame() {
    const inProgress = !finished &&
      (game.rollsLeft < 3 || categories.some((category) => game.scores[category] !== null));
    if (inProgress) setConfirmReset(true);
    else setGame(newGame());
  }

  return (
    <div className={`${styles.game} ${className}`}>
      <GameBoard
        game={game}
        scoreGame={game}
        canPlay={!finished}
        finished={finished}
        completionMessage={t("complete")}
        singlePlayer
        instructions={instructions}
        onRoll={() => setGame(roll(game, game.dice.map(() => faces[Math.floor(Math.random() * faces.length)])))}
        onHold={(id) => setGame(toggleHold(game, id))}
        onScore={(category) => setGame(score(game, category))}
        onReset={startNewGame}
      />
      <Dialog
        open={confirmReset}
        title={t("resetTitle")}
        description={t("resetDescription")}
        onClose={() => setConfirmReset(false)}
        actions={
          <>
            <button type="button" onClick={() => setConfirmReset(false)}>{t("cancel")}</button>
            <button type="button" data-variant="primary" onClick={() => {
              setGame(newGame());
              setConfirmReset(false);
            }}>{t("confirm")}</button>
          </>
        }
      />
    </div>
  );
}
