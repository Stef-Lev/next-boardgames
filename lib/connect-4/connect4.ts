export type Player = 1 | 2;
export type Cell = Player | 0;
export type Board = Cell[][];
export type Position = { row: number; col: number };
export type Game = { board: Board; turn: Player; winner: Player | null; winningCells: Position[]; draw: boolean; lastMove: Position | null };

export type Outcome = "win" | "lose" | "draw";
export type CpuDifficulty = "easy" | "medium" | "hard";

export const ROWS = 6;
export const COLS = 7;

export function newGame(): Game {
  return { board: Array.from({ length: ROWS }, () => Array<Cell>(COLS).fill(0)), turn: 1, winner: null,   winningCells: [], draw: false, lastMove: null };
}

export function playMove(game: Game, column: number): Game {
  if (game.winner || game.draw) throw new Error("The game is already over.");
  if (!Number.isInteger(column) || column < 0 || column >= COLS) throw new Error("Choose a column on the board.");
  const row = game.board.findLastIndex((cells) => cells[column] === 0);
  if (row === -1) throw new Error("That column is full.");
  const board = game.board.map((cells) => [...cells]);
  board[row][column] = game.turn;
  for (const [dr, dc] of [[0, 1], [1, 0], [1, 1], [1, -1]]) {
    const cells: Position[] = [{ row, col: column }];
    for (const direction of [-1, 1]) {
      for (let distance = 1; distance < 4; distance++) {
        const r = row + dr * distance * direction;
        const c = column + dc * distance * direction;
        if (board[r]?.[c] !== game.turn) break;
        cells.push({ row: r, col: c });
      }
    }
    if (cells.length >= 4) return { board, turn: game.turn, winner: game.turn, winningCells: cells, draw: false, lastMove: { row, col: column } };
  }
  return { board, turn: game.turn === 1 ? 2 : 1, winner: null, winningCells: [], draw: board[0].every(Boolean), lastMove: { row, col: column } };
}

export function getOutcome(game: Game, you: Player): Outcome | null {
  if (game.winner) return game.winner === you ? "win" : "lose";
  return game.draw ? "draw" : null;
}

export function cpuMove(game: Game, difficulty: CpuDifficulty = "medium", random = Math.random): number {
  const valid = [3, 2, 4, 1, 5, 0, 6].filter((column) => game.board[0][column] === 0);
  if (!valid.length || game.winner || game.draw) throw new Error("No moves are available.");
  if (difficulty === "easy") {
    return valid[Math.min(Math.floor(random() * valid.length), valid.length - 1)];
  }
  if (difficulty === "hard") return hardCpuMove(game, valid);

  const winning = valid.find((column) => playMove(game, column).winner === game.turn);
  if (winning !== undefined) return winning;
  const opponent: Player = game.turn === 1 ? 2 : 1;
  const blocking = valid.find((column) => playMove({ ...game, turn: opponent }, column).winner === opponent);
  if (blocking !== undefined) return blocking;
  const safe = valid.filter((column) => {
    const next = playMove(game, column);
    return !valid.some((reply) => next.board[0][reply] === 0 && playMove(next, reply).winner === opponent);
  });
  return (safe.length ? safe : valid)[0];
}

function hardCpuMove(game: Game, valid: number[]): number {
  const cpu = game.turn;
  let bestColumn = valid[0];
  let bestScore = Number.NEGATIVE_INFINITY;
  let alpha = Number.NEGATIVE_INFINITY;
  const beta = Number.POSITIVE_INFINITY;
  for (const column of valid) {
    const next = playMove(game, column);
    const score = search(next, 5, alpha, beta, cpu);
    if (score > bestScore) {
      bestScore = score;
      bestColumn = column;
    }
    alpha = Math.max(alpha, bestScore);
  }
  return bestColumn;
}

function search(game: Game, depth: number, alpha: number, beta: number, cpu: Player): number {
  if (game.winner) return game.winner === cpu ? 100_000 + depth : -100_000 - depth;
  if (game.draw) return 0;
  if (depth === 0) return evaluate(game, cpu);
  const valid = [3, 2, 4, 1, 5, 0, 6].filter((column) => game.board[0][column] === 0);
  if (!valid.length) return 0;

  if (game.turn === cpu) {
    let value = Number.NEGATIVE_INFINITY;
    for (const column of valid) {
      value = Math.max(value, search(playMove(game, column), depth - 1, alpha, beta, cpu));
      alpha = Math.max(alpha, value);
      if (alpha >= beta) break;
    }
    return value;
  }

  let value = Number.POSITIVE_INFINITY;
  for (const column of valid) {
    value = Math.min(value, search(playMove(game, column), depth - 1, alpha, beta, cpu));
    beta = Math.min(beta, value);
    if (alpha >= beta) break;
  }
  return value;
}

function evaluate(game: Game, cpu: Player): number {
  const opponent: Player = cpu === 1 ? 2 : 1;
  let score = 0;
  for (let row = 0; row < ROWS; row++) {
    if (game.board[row][3] === cpu) score += 3;
    else if (game.board[row][3] === opponent) score -= 3;
  }

  for (let row = 0; row < ROWS; row++) {
    for (let column = 0; column < COLS; column++) {
      for (const [rowStep, columnStep] of [[0, 1], [1, 0], [1, 1], [1, -1]] as const) {
        const endRow = row + rowStep * 3;
        const endColumn = column + columnStep * 3;
        if (endRow >= ROWS || endColumn < 0 || endColumn >= COLS) continue;
        const window = Array.from({ length: 4 }, (_, index) =>
          game.board[row + rowStep * index][column + columnStep * index],
        );
        const cpuCount = window.filter((cell) => cell === cpu).length;
        const opponentCount = window.filter((cell) => cell === opponent).length;
        const emptyCount = 4 - cpuCount - opponentCount;
        if (cpuCount && opponentCount) continue;
        if (cpuCount === 3 && emptyCount === 1) score += 80;
        else if (cpuCount === 2 && emptyCount === 2) score += 12;
        else if (cpuCount === 1 && emptyCount === 3) score += 2;
        if (opponentCount === 3 && emptyCount === 1) score -= 100;
        else if (opponentCount === 2 && emptyCount === 2) score -= 14;
        else if (opponentCount === 1 && emptyCount === 3) score -= 2;
      }
    }
  }
  return score;
}
