import assert from "node:assert/strict";
import { test } from "vitest";
import {
  categories,
  isGameOver,
  isNewYahtzeeRoll,
  newGame,
  roll,
  score,
  scoreOptions,
  toggleHold,
  totals,
  type Face,
} from "./yahtzee";

test("detects new Yahtzee rolls without repeating on holds or resets", () => {
  const initial = newGame();
  const mixed = roll(initial, [5, 5, 5, 5, 2]);
  assert.equal(isNewYahtzeeRoll(initial, mixed), false);

  const fourHeld = [0, 1, 2, 3].reduce(toggleHold, mixed);
  const yahtzee = roll(fourHeld, [1, 1, 1, 1, 5]);
  assert.equal(isNewYahtzeeRoll(fourHeld, yahtzee), true);
  assert.equal(isNewYahtzeeRoll(yahtzee, toggleHold(yahtzee, 4)), false);
  assert.equal(isNewYahtzeeRoll(yahtzee, score(yahtzee, "yahtzee")), false);
  assert.equal(isNewYahtzeeRoll(yahtzee, roll(yahtzee, [1, 1, 1, 1, 5])), true);

  const allHeld = toggleHold(yahtzee, 4);
  assert.equal(isNewYahtzeeRoll(allHeld, roll(allHeld, [1, 1, 1, 1, 1])), false);
  assert.equal(isNewYahtzeeRoll(initial, roll(initial, [3, 3, 3, 3, 3])), true);
});

test("scores combinations, including duplicate dice in a small straight", () => {
  const game = roll(newGame(), [1, 2, 2, 3, 4]);
  const options = scoreOptions(game);
  assert.equal(options.two, 4);
  assert.equal(options.smallS, 30);
  assert.equal(options.largeS, 0);
  assert.equal(options.fullHouse, 0);
  assert.equal(options.chance, 12);
  assert.equal(scoreOptions(roll(newGame(), [2, 2, 3, 3, 3])).fullHouse, 25);
  assert.equal(scoreOptions(roll(newGame(), [2, 3, 4, 5, 6])).largeS, 40);
  assert.equal(scoreOptions(roll(newGame(), [5, 5, 5, 5, 5])).fullHouse, 0);
});

test("holds dice, limits rolls and scores zero only once per category", () => {
  let game = roll(newGame(), [1, 2, 3, 4, 5]);
  game = toggleHold(game, 0);
  game = roll(game, [6, 6, 6, 6, 6]);
  assert.deepEqual(game.dice.map((die) => die.value), [1, 6, 6, 6, 6]);
  game = roll(game, [6, 6, 6, 6, 6]);
  assert.throws(() => roll(game, [1, 1, 1, 1, 1]), /Cannot roll/);
  game = score(game, "two");
  assert.equal(game.scores.two, 0);
  assert.equal(game.rollsLeft, 3);
  assert.ok(game.dice.every((die) => die.value === null && !die.held));
  assert.throws(() => score(game, "two"), /cannot be scored/);
  assert.equal(scoreOptions(roll(game, [2, 2, 2, 2, 2])).two, undefined);
});

test("applies upper bonus at 63 points", () => {
  const game = newGame();
  Object.assign(game.scores, { one: 3, two: 6, three: 9, four: 12, five: 15, six: 17 });
  assert.deepEqual(totals(game), { upper: 62, bonus: 0, total: 62 });
  game.scores.six = 18;
  assert.deepEqual(totals(game), { upper: 63, bonus: 35, total: 98 });
});

test("enforces joker placement and awards bonus only for a scored Yahtzee", () => {
  let game = score(roll(newGame(), [6, 6, 6, 6, 6]), "yahtzee");
  game = roll(game, [5, 5, 5, 5, 5]);
  assert.deepEqual(scoreOptions(game), { five: 25 });
  game = score(game, "five");
  assert.equal(game.yahtzeeBonus, 100);
  game = roll(game, [5, 5, 5, 5, 5]);
  assert.equal(scoreOptions(game).fullHouse, 25);
  assert.equal(scoreOptions(game).smallS, 30);
  assert.equal(scoreOptions(game).largeS, 40);
  assert.equal(scoreOptions(game).one, undefined);
  game = score(game, "fullHouse");
  assert.equal(game.yahtzeeBonus, 200);
  assert.equal(totals(game).total, 300);

  const scratched = score(roll(newGame(), [1, 2, 3, 4, 5]), "yahtzee");
  const extra = score(roll(scratched, [3, 3, 3, 3, 3]), "three");
  assert.equal(extra.yahtzeeBonus, 0);
});

test("joker uses an open upper box when all lower boxes are filled", () => {
  const game = newGame();
  Object.assign(game.scores, {
    five: 25, threeOAK: 0, fourOAK: 0, fullHouse: 0,
    smallS: 0, largeS: 0, yahtzee: 50, chance: 0,
  });
  const options = scoreOptions(roll(game, [5, 5, 5, 5, 5]));
  assert.equal(options.one, 0);
  assert.equal(options.six, 0);
  assert.equal(options.five, undefined);
});

test("ends after all 13 categories and rejects further rolls", () => {
  let game = newGame();
  const dice: Face[] = [1, 2, 3, 4, 5];
  for (const category of categories) {
    game = score(roll(game, dice), category);
  }
  assert.equal(isGameOver(game), true);
  assert.throws(() => roll(game, dice), /Cannot roll/);
  assert.deepEqual(scoreOptions(game), {});
});
