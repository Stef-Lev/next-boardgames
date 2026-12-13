import assert from "node:assert/strict";
import { test } from "vitest";
import { chooseCpuCategory, chooseCpuHolds } from "./yahtzee-cpu";
import { newGame, roll } from "./yahtzee";

test("easy CPU holds are randomized", () => {
  const game = roll(newGame(), [1, 2, 3, 4, 5]);
  assert.deepEqual(chooseCpuHolds(game, "easy", () => 0.9), [true, true, true, true, true]);
});

test("medium CPU keeps a near-complete straight", () => {
  const game = roll(newGame(), [1, 2, 3, 4, 6]);
  assert.deepEqual(chooseCpuHolds(game, "medium"), [true, true, true, true, false]);
});

test("hard CPU scores a four of a kind rather than spending the same roll on chance", () => {
  const game = roll(newGame(), [6, 6, 6, 6, 2]);
  assert.equal(chooseCpuCategory(game, "hard"), "fourOAK");
});
