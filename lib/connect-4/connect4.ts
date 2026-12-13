export type Player = 1 | 2;
export type Cell = Player | 0;
export type Board = Cell[][];
export type Position = { row: number; col: number };
export type Game = { board: Board; turn: Player; winner: Player | null; winningCells: Position[]; draw: boolean; lastMove: Position | null };

export type Outcome = "win" | "lose" | "draw";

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

export function cpuMove(game: Game): number {
  const valid = [3, 2, 4, 1, 5, 0, 6].filter((column) => game.board[0][column] === 0);
  if (!valid.length || game.winner || game.draw) throw new Error("No moves are available.");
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
