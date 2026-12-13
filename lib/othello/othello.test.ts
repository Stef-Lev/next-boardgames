import assert from "node:assert/strict";
import { test } from "vitest";
import { chooseCpuMove, createBoard, getGameOutcome, legalMoves, nextPlayer, playMove, score, type Board } from "./othello";

test("the starting position has four legal moves for either player", () => {
  const board = createBoard();
  assert.equal(legalMoves(board, 1).length, 4);
  assert.equal(legalMoves(board, 2).length, 4);
});

test("a move flips captured discs and keeps the original board unchanged", () => {
  const board = createBoard();
  const next = playMove(board, 1, 2, 3);

  assert.equal(next[2][3], 1);
  assert.equal(next[3][3], 1);
  assert.equal(board[3][3], 2);
  assert.deepEqual(score(next), { black: 4, white: 1 });
});

test("illegal moves are rejected", () => {
  assert.throws(() => playMove(createBoard(), 1, 0, 0), /not a legal move/);
});

test("game outcome reflects the player's score, including a draw", () => {
  const board: Board = Array.from({ length: 8 }, () => Array<0 | 1 | 2>(8).fill(0));
  board[0][0] = 1;
  board[0][1] = 1;
  board[0][2] = 2;

  assert.equal(getGameOutcome(board, 1), "win");
  assert.equal(getGameOutcome(board, 2), "lose");

  board[0][1] = 0;
  assert.equal(getGameOutcome(board, 1), "draw");
  assert.equal(getGameOutcome(board, 2), "draw");
});

test("the next player switches to the opponent when a move is available", () => {
  assert.equal(nextPlayer(playMove(createBoard(), 1, 2, 3), 1), 2);
});

test("easy CPU chooses a legal move", () => {
  const board = createBoard();
  const move = chooseCpuMove(board, "easy");
  assert.ok(move);
  assert.ok(legalMoves(board, 2).some((legal) => legal.row === move.row && legal.col === move.col));
});

test("CPU can choose a legal move when playing black", () => {
  const board: Board = Array.from({ length: 8 }, () => Array<0 | 1 | 2>(8).fill(0));
  board[0][1] = 2;
  board[0][2] = 1;

  assert.deepEqual(chooseCpuMove(board, "hard", 1), { row: 0, col: 0 });
});

test("hard CPU takes a legal corner when it is available", () => {
  const board: Board = Array.from({ length: 8 }, () => Array<0 | 1 | 2>(8).fill(0));
  board[0][1] = 1;
  board[0][2] = 2;
  board[2][2] = 1;
  board[2][3] = 2;

  assert.deepEqual(chooseCpuMove(board, "hard"), { row: 0, col: 0 });
});
