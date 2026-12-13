export type Player = 1 | 2;
export type Cell = Player | 0;
export type Board = Cell[][];
export type Position = { row: number; col: number };
export type CpuDifficulty = "easy" | "medium" | "hard";
export type GameOutcome = "win" | "lose" | "draw";

const DIRECTIONS = [-1, 0, 1].flatMap((row) =>
  [-1, 0, 1].filter((col) => row !== 0 || col !== 0).map((col) => ({ row, col })),
);

export function createBoard(): Board {
  const board: Board = Array.from({ length: 8 }, () => Array<Cell>(8).fill(0));
  board[3][3] = 2;
  board[3][4] = 1;
  board[4][3] = 1;
  board[4][4] = 2;
  return board;
}

function isInside(row: number, col: number) {
  return row >= 0 && row < 8 && col >= 0 && col < 8;
}

export function capturedDiscs(board: Board, player: Player, row: number, col: number): Position[] {
  if (!isInside(row, col) || board[row][col] !== 0) return [];

  const captured: Position[] = [];
  for (const direction of DIRECTIONS) {
    const line: Position[] = [];
    let nextRow = row + direction.row;
    let nextCol = col + direction.col;

    while (isInside(nextRow, nextCol) && board[nextRow][nextCol] === (player === 1 ? 2 : 1)) {
      line.push({ row: nextRow, col: nextCol });
      nextRow += direction.row;
      nextCol += direction.col;
    }

    if (line.length && isInside(nextRow, nextCol) && board[nextRow][nextCol] === player) {
      captured.push(...line);
    }
  }
  return captured;
}

export function legalMoves(board: Board, player: Player): Position[] {
  const moves: Position[] = [];
  for (let row = 0; row < 8; row += 1) {
    for (let col = 0; col < 8; col += 1) {
      if (capturedDiscs(board, player, row, col).length > 0) moves.push({ row, col });
    }
  }
  return moves;
}

export function playMove(board: Board, player: Player, row: number, col: number): Board {
  const captured = capturedDiscs(board, player, row, col);
  if (captured.length === 0) throw new Error("That is not a legal move.");

  const next = board.map((line) => [...line]);
  next[row][col] = player;
  for (const position of captured) next[position.row][position.col] = player;
  return next;
}

export function nextPlayer(board: Board, current: Player): Player | null {
  const opponent: Player = current === 1 ? 2 : 1;
  if (legalMoves(board, opponent).length) return opponent;
  if (legalMoves(board, current).length) return current;
  return null;
}

export function score(board: Board) {
  return board.flat().reduce(
    (result, cell) => {
      if (cell === 1) result.black += 1;
      if (cell === 2) result.white += 1;
      return result;
    },
    { black: 0, white: 0 },
  );
}

export function getGameOutcome(board: Board, player: Player): GameOutcome {
  const { black, white } = score(board);
  const playerScore = player === 1 ? black : white;
  const opponentScore = player === 1 ? white : black;
  if (playerScore === opponentScore) return "draw";
  return playerScore > opponentScore ? "win" : "lose";
}

const POSITION_WEIGHTS = [
  [120, -25, 20, 5, 5, 20, -25, 120],
  [-25, -45, -5, -5, -5, -5, -45, -25],
  [20, -5, 15, 3, 3, 15, -5, 20],
  [5, -5, 3, 3, 3, 3, -5, 5],
  [5, -5, 3, 3, 3, 3, -5, 5],
  [20, -5, 15, 3, 3, 15, -5, 20],
  [-25, -45, -5, -5, -5, -5, -45, -25],
  [120, -25, 20, 5, 5, 20, -25, 120],
];

function evaluateBoard(board: Board, player: Player): number {
  let positional = 0;
  let discDifference = 0;
  const opponent: Player = player === 1 ? 2 : 1;
  for (let row = 0; row < 8; row += 1) {
    for (let col = 0; col < 8; col += 1) {
      const cell = board[row][col];
      if (cell === player) {
        positional += POSITION_WEIGHTS[row][col];
        discDifference += 1;
      } else if (cell === opponent) {
        positional -= POSITION_WEIGHTS[row][col];
        discDifference -= 1;
      }
    }
  }

  const occupied = board.flat().filter((cell) => cell !== 0).length;
  const mobility = legalMoves(board, player).length - legalMoves(board, opponent).length;
  const discWeight = occupied > 48 ? 5 : 1;
  return positional + mobility * 8 + discDifference * discWeight;
}

function searchHardMove(
  board: Board,
  player: Player,
  perspective: Player,
  depth: number,
  alpha: number,
  beta: number,
): number {
  const moves = legalMoves(board, player);
  if (depth === 0) return evaluateBoard(board, perspective);

  if (moves.length === 0) {
    const opponent: Player = player === 1 ? 2 : 1;
    if (legalMoves(board, opponent).length === 0) {
      const { black, white } = score(board);
      return (perspective === 1 ? black - white : white - black) * 10_000;
    }
    return searchHardMove(board, opponent, perspective, depth - 1, alpha, beta);
  }

  const maximizing = player === perspective;
  let best = maximizing ? -Infinity : Infinity;
  for (const move of moves) {
    const next = playMove(board, player, move.row, move.col);
    const value = searchHardMove(next, player === 1 ? 2 : 1, perspective, depth - 1, alpha, beta);
    best = maximizing ? Math.max(best, value) : Math.min(best, value);
    if (maximizing) alpha = Math.max(alpha, best);
    else beta = Math.min(beta, best);
    if (beta <= alpha) break;
  }
  return best;
}

export function chooseCpuMove(board: Board, difficulty: CpuDifficulty = "medium", player: Player = 2): Position | null {
  const moves = legalMoves(board, player);
  if (moves.length === 0) return null;
  const opponent: Player = player === 1 ? 2 : 1;

  if (difficulty === "easy") {
    return moves[Math.floor(Math.random() * moves.length)];
  }

  if (difficulty === "medium") {
    return moves
      .map((move) => {
        const next = playMove(board, player, move.row, move.col);
        const opponentMoves = legalMoves(next, opponent).length;
        const value = evaluateBoard(next, player) - opponentMoves * 4;
        return { move, value };
      })
      .sort((a, b) => b.value - a.value)[0].move;
  }

  return moves
    .map((move) => {
      const next = playMove(board, player, move.row, move.col);
      const nextTurn = nextPlayer(next, player);
      const value = nextTurn === null
        ? evaluateBoard(next, player)
        : searchHardMove(next, nextTurn, player, 3, -Infinity, Infinity);
      return { move, value };
    })
    .sort((a, b) => b.value - a.value)[0].move;
}
