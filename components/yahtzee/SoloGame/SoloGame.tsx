"use client";

import { useState } from "react";
import Dialog from "../../shared/Dialog/Dialog";
import GameBoard from "../GameBoard/GameBoard";
import { categories, isGameOver, newGame, roll, score, toggleHold, type Face } from "../../../lib/yahtzee/yahtzee";
import styles from "./SoloGame.module.css";

const faces: Face[] = [1, 2, 3, 4, 5, 6];

export default function SoloGame({ className = "" }: { className?: string }) {
  const [game, setGame] = useState(newGame);
  const [confirmReset, setConfirmReset] = useState(false);
  const finished = isGameOver(game);
  const instructions = finished
    ? ""
    : game.rollsLeft === 3
      ? "Roll the dice to begin your turn."
      : game.rollsLeft === 0
        ? "Choose an available category to end your turn."
        : "Tap a die to hold it, or choose a score to end your turn.";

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
        completionMessage="Game complete"
        singlePlayer
        instructions={instructions}
        onRoll={() => setGame(roll(game, game.dice.map(() => faces[Math.floor(Math.random() * faces.length)])))}
        onHold={(id) => setGame(toggleHold(game, id))}
        onScore={(category) => setGame(score(game, category))}
        onReset={startNewGame}
      />
      <Dialog
        open={confirmReset}
        title="Start a new game?"
        description="Your current progress will be lost."
        onClose={() => setConfirmReset(false)}
        actions={
          <>
            <button type="button" onClick={() => setConfirmReset(false)}>Keep playing</button>
            <button type="button" data-variant="primary" onClick={() => {
              setGame(newGame());
              setConfirmReset(false);
            }}>Start new game</button>
          </>
        }
      />
    </div>
  );
}
