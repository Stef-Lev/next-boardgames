import { categories, scoreOptions, upperCategories, type Category, type Face, type Game } from "./yahtzee";

export type CpuDifficulty = "easy" | "medium" | "hard";

type HoldPlan = {
  holds: boolean[];
  matches: number;
  utility: number;
};

const futureValues: Record<Category, number> = {
  one: 2,
  two: 5,
  three: 8,
  four: 11,
  five: 15,
  six: 19,
  threeOAK: 17,
  fourOAK: 13,
  fullHouse: 22,
  smallS: 23,
  largeS: 17,
  yahtzee: 12,
  chance: 22,
};

function diceValues(game: Game): Face[] {
  const values = game.dice.map((die) => die.value);
  if (values.some((value) => value === null)) {
    throw new Error("The CPU needs a complete roll before choosing.");
  }
  return values.filter((value): value is Face => value !== null);
}

function straightPlans(values: number[], game: Game): HoldPlan[] {
  const sequences: { values: number[]; category: "smallS" | "largeS" }[] = [];
  if (game.scores.largeS === null) {
    sequences.push(
      { values: [1, 2, 3, 4, 5], category: "largeS" },
      { values: [2, 3, 4, 5, 6], category: "largeS" },
    );
  }
  if (game.scores.smallS === null) {
    sequences.push(
      { values: [1, 2, 3, 4], category: "smallS" },
      { values: [2, 3, 4, 5], category: "smallS" },
      { values: [3, 4, 5, 6], category: "smallS" },
    );
  }

  return sequences.map(({ values: sequence, category }) => {
    const holds = values.map((value) => sequence.includes(value));
    const matches = holds.filter(Boolean).length;
    return {
      holds,
      matches,
      utility: matches * 6 + (category === "largeS" ? 10 : 4) + (matches >= 3 ? 8 : 0),
    };
  });
}

export function chooseCpuHolds(
  game: Game,
  difficulty: CpuDifficulty,
  random: () => number = Math.random,
): boolean[] {
  const values = diceValues(game);
  if (difficulty === "easy") return values.map(() => random() > 0.5);

  const counts = Array.from({ length: 6 }, (_, index) =>
    values.filter((value) => value === index + 1).length,
  );
  const groups = counts
    .map((count, index) => ({ face: index + 1, count }))
    .sort((a, b) => b.count - a.count || b.face - a.face);
  const bestGroup = groups[0];
  const groupHolds = values.map((value) => value === bestGroup.face);
  const sequences = straightPlans(values, game);
  const bestStraight = sequences.sort((a, b) => b.matches - a.matches || b.utility - a.utility)[0];

  if (difficulty === "medium") {
    if (bestStraight && bestStraight.matches >= 3) return bestStraight.holds;
    return groupHolds;
  }

  const plans: HoldPlan[] = [{
    holds: groupHolds,
    matches: bestGroup.count,
    utility: bestGroup.count * bestGroup.face +
      (bestGroup.count >= 2 ? 10 : 0) +
      (bestGroup.count >= 3 ? 8 : 0) +
      (bestGroup.count >= 4 ? 8 : 0) +
      (game.scores.yahtzee === null ? 8 : 0),
  }];
  plans.push(...sequences);

  if (game.scores.fullHouse === null) {
    for (let first = 0; first < counts.length; first += 1) {
      for (let second = first + 1; second < counts.length; second += 1) {
        if (counts[first] < 2 || counts[second] < 2) continue;
        const faceA = first + 1;
        const faceB = second + 1;
        let heldA = 0;
        let heldB = 0;
        const holds = values.map((value) => {
          if (value === faceA && heldA < 3) {
            heldA += 1;
            return true;
          }
          if (value === faceB && heldB < 2) {
            heldB += 1;
            return true;
          }
          return false;
        });
        plans.push({
          holds,
          matches: holds.filter(Boolean).length,
          utility: holds.filter(Boolean).length * 5 + 10,
        });
      }
    }
  }

  return plans.sort((a, b) => b.utility - a.utility || b.matches - a.matches)[0].holds;
}

export function chooseCpuCategory(
  game: Game,
  difficulty: CpuDifficulty,
  random: () => number = Math.random,
): Category {
  const options = scoreOptions(game);
  const available = categories.filter((category) => options[category] !== undefined);
  if (available.length === 0) throw new Error("The CPU has no available category to score.");

  if (difficulty === "easy") {
    return available[Math.min(Math.floor(random() * available.length), available.length - 1)];
  }

  if (difficulty === "medium") {
    return available.reduce((best, category) =>
      (options[category] ?? 0) > (options[best] ?? 0) ? category : best,
    );
  }

  const upperTotal = upperCategories.reduce((total, category) => total + (game.scores[category] ?? 0), 0);
  return available.reduce((best, category) => {
    const points = options[category] ?? 0;
    const bestPoints = options[best] ?? 0;
    const upperBonus = upperCategories.some((upper) => upper === category) &&
      upperTotal < 63 && upperTotal + points >= 63 ? 5 : 0;
    const bestUpperBonus = upperCategories.some((upper) => upper === best) &&
      upperTotal < 63 && upperTotal + bestPoints >= 63 ? 5 : 0;
    const value = points - futureValues[category] + upperBonus;
    const bestValue = bestPoints - futureValues[best] + bestUpperBonus;
    return value > bestValue ? category : best;
  });
}
