import { strict as assert } from "node:assert";
import { test } from "vitest";
import { cpuMove, newGame, playMove, type Game } from "./connect4";

function moves(columns: number[]): Game {
  return columns.reduce((game, column) => playMove(game, column), newGame());
}

test("discs fall to the lowest empty row and turns alternate", () => {
  const game = moves([3, 3]);
  assert.equal(game.board[5][3], 1);
  assert.equal(game.board[4][3], 2);
  assert.equal(game.turn, 1);
});

test("detects horizontal, vertical and diagonal wins", () => {
  for (const sequence of [
    [0, 0, 1, 1, 2, 2, 3],
    [0, 1, 0, 1, 0, 1, 0],
    [0, 1, 1, 2, 4, 2, 2, 3, 4, 3, 5, 3, 3],
    [6, 5, 5, 4, 2, 4, 4, 3, 2, 3, 1, 3, 3],
  ]) {
    const game = moves(sequence);
    assert.equal(game.winner, 1);
    assert.ok(game.winningCells.length >= 4);
    assert.throws(() => playMove(game, 0), /already over/);
  }
});

test("rejects invalid and full columns without changing the board", () => {
  const game = moves([0, 0, 0, 0, 0, 0]);
  assert.throws(() => playMove(game, 0), /full/);
  for (const column of [-1, 7, 1.5, NaN]) assert.throws(() => playMove(game, column), /column/);
  assert.equal(game.board[0][1], 0);
});

test("detects a draw when the final space is filled", () => {
  const game = moves([0,1,4,3,2,3,2,1,5,6,6,4,2,2,1,0,5,5,2,0,5,4,0,6,1,0,6,5,4,4,2,1,4,0,6,6,5,1,3,3,3,3]);
  assert.equal(game.draw, true);
  assert.equal(game.winner, null);
});

test("easy CPU makes a random legal move", () => {
  assert.equal(cpuMove(newGame(), "easy", () => 0), 3);
  assert.equal(cpuMove(newGame(), "easy", () => 0.999), 6);
});

test("medium and hard CPUs take a win or block an immediate threat", () => {
  assert.equal(cpuMove(moves([6, 0, 6, 1, 5, 2, 5])), 3);
  assert.equal(cpuMove(moves([0, 6, 1, 6, 2])), 3);
  assert.equal(cpuMove(moves([6, 0, 6, 1, 5, 2, 5]), "hard"), 3);
  assert.equal(cpuMove(moves([0, 6, 1, 6, 2]), "hard"), 3);
});
