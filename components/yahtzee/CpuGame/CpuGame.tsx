"use client";

import { useEffect, useState } from "react";
import Dialog from "../../shared/Dialog/Dialog";
import GameBoard from "../GameBoard/GameBoard";
import MultiplayerScoreTable from "../MultiplayerScoreTable/MultiplayerScoreTable";
import { categories, isGameOver, newGame, roll, score, scoreOptions, toggleHold, totals, type Category, type Face, type Game } from "../../../lib/yahtzee/yahtzee";
import { chooseCpuCategory, chooseCpuHolds, type CpuDifficulty } from "../../../lib/yahtzee/yahtzee-cpu";
import styles from "./CpuGame.module.css";

const faces: Face[] = [1, 2, 3, 4, 5, 6];
const difficultyLabels: Record<CpuDifficulty, string> = {
  easy: "Easy",
  medium: "Medium",
  hard: "Hard",
};

type Props = {
  difficulty: CpuDifficulty;
  onChangeDifficulty: () => void;
  className?: string;
};

function randomRoll(game: Game): Game {
  return roll(game, Array.from({ length: 5 }, () => faces[Math.floor(Math.random() * faces.length)]));
}

function cpuRoll(game: Game, difficulty: CpuDifficulty): Game {
  const next = randomRoll(game);
  const holds = chooseCpuHolds(next, difficulty);
  return {
    ...next,
    dice: next.dice.map((die, index) => ({ ...die, held: holds[index] })),
  };
}

export default function CpuGame({ difficulty, onChangeDifficulty, className }: Props) {
  const [humanGame, setHumanGame] = useState(newGame);
  const [cpuGame, setCpuGame] = useState(newGame);
  const [currentPlayer, setCurrentPlayer] = useState<0 | 1>(0);
  const [confirmReset, setConfirmReset] = useState(false);
  const [pendingDifficultyChange, setPendingDifficultyChange] = useState(false);
  const finished = isGameOver(humanGame) && isGameOver(cpuGame);
  const humanTurn = currentPlayer === 0 && !finished;
  const activeGame = currentPlayer === 0 ? humanGame : cpuGame;
  const humanTotal = totals(humanGame).total;
  const cpuTotal = totals(cpuGame).total;
  const completionMessage = humanTotal === cpuTotal ? "It's a tie" : humanTotal > cpuTotal ? "You win" : "You lose";

  useEffect(() => {
    if (currentPlayer !== 1 || finished) return;

    const timer = window.setTimeout(() => {
      if (cpuGame.rollsLeft === 0) {
        setCpuGame((game) => score(game, chooseCpuCategory(game, difficulty)));
        setCurrentPlayer(0);
        return;
      }
      setCpuGame((game) => cpuRoll(game, difficulty));
    }, 650);

    return () => window.clearTimeout(timer);
  }, [cpuGame, currentPlayer, difficulty, finished]);

  const instructions = finished
    ? ""
    : currentPlayer === 1
      ? `${difficultyLabels[difficulty]} CPU is thinking…`
      : humanGame.rollsLeft === 3
        ? "Roll the dice to begin your turn."
        : humanGame.rollsLeft === 0
          ? "Choose an available category to end your turn."
          : "Tap a die to hold it, or choose a score to end your turn.";

  function startNewGame() {
    if (matchInProgress()) setConfirmReset(true);
    else resetGame();
  }

  function matchInProgress() {
    return !finished &&
      (currentPlayer !== 0 ||
        humanGame.rollsLeft < 3 ||
        cpuGame.rollsLeft < 3 ||
        categories.some((category) => humanGame.scores[category] !== null));
  }

  function requestDifficultyChange() {
    if (matchInProgress()) {
      setPendingDifficultyChange(true);
      setConfirmReset(true);
    } else {
      onChangeDifficulty();
    }
  }

  function resetGame() {
    const changeDifficulty = pendingDifficultyChange;
    setHumanGame(newGame());
    setCpuGame(newGame());
    setCurrentPlayer(0);
    setConfirmReset(false);
    setPendingDifficultyChange(false);
    if (changeDifficulty) onChangeDifficulty();
  }

  function cancelReset() {
    setConfirmReset(false);
    setPendingDifficultyChange(false);
  }

  function scoreForHuman(category: Category) {
    setHumanGame((game) => score(game, category));
    setCurrentPlayer(1);
  }

  return (
    <>
      <GameBoard
        className={className}
        game={activeGame}
        scoreGame={humanGame}
        canPlay={humanTurn}
        finished={finished}
        completionMessage={completionMessage}
        instructions={instructions}
        onRoll={() => setHumanGame((game) => randomRoll(game))}
        onHold={(id) => setHumanGame((game) => toggleHold(game, id))}
        onScore={scoreForHuman}
        onReset={startNewGame}
        scoreTable={
          <MultiplayerScoreTable
            ownPlayer={{ game: humanGame }}
            opponent={{ game: cpuGame }}
            options={humanTurn ? scoreOptions(humanGame) : {}}
            onScore={scoreForHuman}
            opponentLabel="CPU"
          />
        }
      >
        <div className={styles.roomBar}>
          <div className={styles.players}>
            <div className={`${styles.player} ${currentPlayer === 0 && !finished ? styles.activePlayer : ""}`}>
              <span className={styles.playerName}>You</span>
              <strong>{humanTotal}</strong>
              <small>{currentPlayer === 0 && !finished ? "Your turn" : "Score"}</small>
            </div>
            <div className={`${styles.player} ${currentPlayer === 1 && !finished ? styles.activePlayer : ""}`}>
              <span className={styles.playerName}>{difficultyLabels[difficulty]} CPU</span>
              <strong>{cpuTotal}</strong>
              <small>{currentPlayer === 1 && !finished ? "Thinking…" : "Score"}</small>
            </div>
          </div>
          <div className={styles.difficulty}>
            <span>CPU LEVEL</span>
            <strong>{difficultyLabels[difficulty]}</strong>
            <button type="button" onClick={requestDifficultyChange}>Change</button>
          </div>
        </div>
      </GameBoard>
      <Dialog
        open={confirmReset}
        title={pendingDifficultyChange ? "Change CPU difficulty?" : "Start a new match?"}
        description="Your current match progress will be lost."
        onClose={cancelReset}
        actions={
          <>
            <button type="button" onClick={cancelReset}>Keep playing</button>
            <button type="button" data-variant="primary" onClick={resetGame}>
              {pendingDifficultyChange ? "Choose difficulty" : "Start new match"}
            </button>
          </>
        }
      />
    </>
  );
}
