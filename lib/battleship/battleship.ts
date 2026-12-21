export const SIZE = 10;
export const FLEET = [
  { name: "Carrier", length: 5 },
  { name: "Battleship", length: 4 },
  { name: "Cruiser", length: 3 },
  { name: "Submarine", length: 3 },
  { name: "Destroyer", length: 2 },
] as const;

export type Position = { row: number; col: number };
export type Orientation = "horizontal" | "vertical";
export type ShipName = (typeof FLEET)[number]["name"];
export type Ship = { name: ShipName; length: number; start: Position; orientation: Orientation };
export type Shot = Position & { hit: boolean };
export type Board = { ships: Ship[]; shots: Shot[] };
export type CpuDifficulty = "easy" | "medium" | "hard";

export function cells(ship: Ship): Position[] {
  return Array.from({ length: ship.length }, (_, i) => ({
    row: ship.start.row + (ship.orientation === "vertical" ? i : 0),
    col: ship.start.col + (ship.orientation === "horizontal" ? i : 0),
  }));
}

export function samePosition(a: Position, b: Position): boolean {
  return a.row === b.row && a.col === b.col;
}

export function canPlace(ships: Ship[], ship: Ship): boolean {
  const occupied = ships.flatMap(cells);
  return cells(ship).every((p) =>
    Number.isInteger(p.row) && Number.isInteger(p.col) &&
    p.row >= 0 && p.row < SIZE && p.col >= 0 && p.col < SIZE &&
    !occupied.some((other) => samePosition(p, other)),
  );
}

export function placeFleetShip(ships: Ship[], ship: Ship): Ship[] | null {
  const otherShips = ships.filter((item) => item.name !== ship.name);
  return canPlace(otherShips, ship) ? [...otherShips, ship] : null;
}

export function randomFleet(): Ship[] {
  const ships: Ship[] = [];
  for (const spec of FLEET) {
    const choices: Ship[] = [];
    for (let row = 0; row < SIZE; row++) {
      for (let col = 0; col < SIZE; col++) {
        for (const orientation of ["horizontal", "vertical"] as const) {
          const ship = { ...spec, start: { row, col }, orientation };
          if (canPlace(ships, ship)) choices.push(ship);
        }
      }
    }
    if (!choices.length) return randomFleet();
    ships.push(choices[Math.floor(Math.random() * choices.length)]);
  }
  return ships;
}

export function fire(board: Board, position: Position): Board {
  if (!Number.isInteger(position.row) || !Number.isInteger(position.col) ||
      position.row < 0 || position.row >= SIZE || position.col < 0 || position.col >= SIZE ||
      board.shots.some((shot) => samePosition(shot, position))) {
    throw new Error("Invalid or repeated shot.");
  }
  const hit = board.ships.some((ship) => cells(ship).some((cell) => samePosition(cell, position)));
  return { ...board, shots: [...board.shots, { ...position, hit }] };
}

export function isSunk(ship: Ship, shots: Shot[]): boolean {
  return cells(ship).every((cell) => shots.some((shot) => shot.hit && samePosition(shot, cell)));
}

export function shotEffect(board: Board, shot: Shot): "hit" | "bomb" | null {
  if (!shot.hit) return null;
  const ship = board.ships.find((item) => cells(item).some((cell) => samePosition(cell, shot)));
  if (!ship) throw new Error("Hit does not match a ship.");
  return isSunk(ship, board.shots) ? "bomb" : "hit";
}

export function defeated(board: Board): boolean {
  return board.ships.length === FLEET.length && board.ships.every((ship) => isSunk(ship, board.shots));
}

export function cpuTarget(board: Board, difficulty: CpuDifficulty = "medium", random = Math.random): Position {
  const available: Position[] = [];
  for (let row = 0; row < SIZE; row++) {
    for (let col = 0; col < SIZE; col++) {
      if (!board.shots.some((shot) => samePosition(shot, { row, col }))) available.push({ row, col });
    }
  }
  if (!available.length) throw new Error("No shots remaining.");
  if (difficulty === "easy") {
    return available[Math.max(0, Math.min(Math.floor(random() * available.length), available.length - 1))];
  }
  const hits = board.shots.filter((shot) => shot.hit && !board.ships.some((ship) =>
    isSunk(ship, board.shots) && cells(ship).some((cell) => samePosition(cell, shot)),
  ));
  if (difficulty === "hard") return hardCpuTarget(board, available, hits, random);
  const nearby = available.filter((p) => hits.some((hit) =>
    Math.abs(hit.row - p.row) + Math.abs(hit.col - p.col) === 1,
  ));
  const choices = nearby.length ? nearby : available;
  return choices[Math.max(0, Math.min(Math.floor(random() * choices.length), choices.length - 1))];
}

function hardCpuTarget(board: Board, available: Position[], hits: Position[], random: () => number): Position {
  const key = ({ row, col }: Position) => `${row},${col}`;
  const misses = new Set(board.shots.filter((shot) => !shot.hit).map(key));
  const sunkCells = new Set(board.ships
    .filter((ship) => isSunk(ship, board.shots))
    .flatMap((ship) => cells(ship).map(key)));
  const shipLengths = board.ships.length
    ? board.ships.filter((ship) => !isSunk(ship, board.shots)).map((ship) => ship.length)
    : FLEET.map((ship) => ship.length);
  const availableKeys = new Set(available.map(key));
  const probabilities = new Map<string, number>();

  for (const length of shipLengths) {
    for (const orientation of ["horizontal", "vertical"] as const) {
      const maxRow = orientation === "vertical" ? SIZE - length : SIZE - 1;
      const maxCol = orientation === "horizontal" ? SIZE - length : SIZE - 1;
      for (let row = 0; row <= maxRow; row++) {
        for (let col = 0; col <= maxCol; col++) {
          const placement = Array.from({ length }, (_, index) => ({
            row: row + (orientation === "vertical" ? index : 0),
            col: col + (orientation === "horizontal" ? index : 0),
          }));
          const placementKeys = placement.map(key);
          if (placementKeys.some((cell) => misses.has(cell) || sunkCells.has(cell))) continue;
          if (hits.length && !placement.some((cell) => hits.some((hit) => samePosition(cell, hit)))) continue;
          for (const cell of placementKeys) {
            if (availableKeys.has(cell)) probabilities.set(cell, (probabilities.get(cell) ?? 0) + 1);
          }
        }
      }
    }
  }

  const best = available.reduce((maximum, position) => Math.max(maximum, probabilities.get(key(position)) ?? 0), 0);
  if (best === 0) return available[Math.max(0, Math.min(Math.floor(random() * available.length), available.length - 1))];
  const targets = available.filter((position) => (probabilities.get(key(position)) ?? 0) === best);
  return targets[Math.max(0, Math.min(Math.floor(random() * targets.length), targets.length - 1))];
}

export function coordinate(position: Position): string {
  return `${String.fromCharCode(65 + position.row)}${position.col + 1}`;
}
