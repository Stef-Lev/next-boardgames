export const upperCategories = ["one", "two", "three", "four", "five", "six"] as const;
export const lowerCategories = [
  "threeOAK",
  "fourOAK",
  "fullHouse",
  "smallS",
  "largeS",
  "yahtzee",
  "chance",
] as const;
export const categories = [...upperCategories, ...lowerCategories] as const;

export type Category = (typeof categories)[number];
export type Face = 1 | 2 | 3 | 4 | 5 | 6;
export type Scores = Record<Category, number | null>;

export type Die = {
  id: number;
  value: Face | null;
  held: boolean;
  rollId: number;
};

export type Game = {
  dice: Die[];
  rollsLeft: number;
  scores: Scores;
  yahtzeeBonus: number;
};

export function newGame(): Game {
  return {
    dice: Array.from({ length: 5 }, (_, id) => ({
      id,
      value: null,
      held: false,
      rollId: 0,
    })),
    rollsLeft: 3,
    scores: {
      one: null, two: null, three: null, four: null, five: null, six: null,
      threeOAK: null, fourOAK: null, fullHouse: null, smallS: null,
      largeS: null, yahtzee: null, chance: null,
    },
    yahtzeeBonus: 0,
  };
}

export function isGameOver(game: Game): boolean {
  return categories.every((category) => game.scores[category] !== null);
}

export function isNewYahtzeeRoll(previous: Game, game: Game): boolean {
  const firstValue = game.dice[0]?.value;
  return firstValue != null &&
    game.rollsLeft < previous.rollsLeft &&
    game.dice.some((die, index) => die.rollId > previous.dice[index].rollId) &&
    game.dice.every((die) => die.value === firstValue);
}

export function roll(game: Game, values: Face[]): Game {
  if (game.rollsLeft === 0 || isGameOver(game)) {
    throw new Error("Cannot roll now");
  }
  if (values.length !== 5 || values.some((value) => !Number.isInteger(value) || value < 1 || value > 6)) {
    throw new Error("A roll must contain five dice with values from 1 to 6");
  }
  return {
    ...game,
    rollsLeft: game.rollsLeft - 1,
    dice: game.dice.map((die, index) =>
      die.held ? die : { ...die, value: values[index], rollId: die.rollId + 1 }
    ),
  };
}

export function toggleHold(game: Game, id: number): Game {
  if (game.rollsLeft === 3 || isGameOver(game)) {
    throw new Error("Roll the dice before holding them");
  }
  return {
    ...game,
    dice: game.dice.map((die) => die.id === id ? { ...die, held: !die.held } : die),
  };
}

export function scoreOptions(game: Game): Partial<Record<Category, number>> {
  const values = game.dice.map((die) => die.value);
  if (values.some((value) => value === null)) return {};

  const dice = values.filter((value): value is Face => value !== null);
  const counts = Array.from({ length: 6 }, (_, index) =>
    dice.filter((value) => value === index + 1).length
  );
  const sum = dice.reduce((total, value) => total + value, 0);
  const isYahtzee = counts.includes(5);
  const isJoker = isYahtzee && game.scores.yahtzee !== null;
  const matchingUpper = upperCategories[dice[0] - 1];
  const lowerAvailable = lowerCategories.some((category) => game.scores[category] === null);
  const unique = Array.from(new Set(dice)).sort((a, b) => a - b).join("");
  const possibilities: Record<Category, number> = {
    one: counts[0],
    two: counts[1] * 2,
    three: counts[2] * 3,
    four: counts[3] * 4,
    five: counts[4] * 5,
    six: counts[5] * 6,
    threeOAK: counts.some((count) => count >= 3) ? sum : 0,
    fourOAK: counts.some((count) => count >= 4) ? sum : 0,
    fullHouse: isJoker || (counts.includes(3) && counts.includes(2)) ? 25 : 0,
    smallS: isJoker || /1234|2345|3456/.test(unique) ? 30 : 0,
    largeS: isJoker || /12345|23456/.test(unique) ? 40 : 0,
    yahtzee: isYahtzee ? 50 : 0,
    chance: sum,
  };

  const options: Partial<Record<Category, number>> = {};
  for (const category of categories) {
    if (game.scores[category] !== null) continue;
    if (isJoker && game.scores[matchingUpper] === null && category !== matchingUpper) continue;
    if (isJoker && game.scores[matchingUpper] !== null && lowerAvailable && upperCategories.some((upper) => upper === category)) continue;
    options[category] = possibilities[category];
  }
  return options;
}

export function score(game: Game, category: Category): Game {
  const points = scoreOptions(game)[category];
  if (points === undefined) throw new Error("This category cannot be scored");
  const extraYahtzee = game.scores.yahtzee === 50 &&
    game.dice.every((die) => die.value === game.dice[0].value);
  return {
    ...game,
    dice: newGame().dice,
    rollsLeft: 3,
    scores: { ...game.scores, [category]: points },
    yahtzeeBonus: game.yahtzeeBonus + (extraYahtzee ? 100 : 0),
  };
}

export function totals(game: Game) {
  const upper = upperCategories.reduce((total, category) => total + (game.scores[category] ?? 0), 0);
  const bonus = upper >= 63 ? 35 : 0;
  const lower = lowerCategories.reduce((total, category) => total + (game.scores[category] ?? 0), 0);
  return { upper, bonus, total: upper + bonus + lower + game.yahtzeeBonus };
}
