import { useState } from "react";
import { useTranslations } from "next-intl";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import GamePanel from "../../components/othello/GamePanel/GamePanel";
import OthelloBoard from "../../components/othello/OthelloBoard/OthelloBoard";
import { createBoard, legalMoves, nextPlayer, playMove, type Player, type Position } from "../../lib/othello/othello";

const meta = {
  title: "Games/Othello/Components",
  parameters: { layout: "fullscreen" },
  decorators: [
    (Story) => (
      <div style={{ minHeight: "100vh", padding: "var(--ui-space-24)", background: "var(--ui-color-background)", color: "var(--ui-color-text)", fontFamily: "var(--ui-font-body-system)" }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

function BoardDemo({ panel = false }: { panel?: boolean }) {
  const t = useTranslations("othello.examples");
  const [board, setBoard] = useState(createBoard);
  const [turn, setTurn] = useState<Player | null>(1);
  const moves = turn ? legalMoves(board, turn) : [];
  function move(position: Position) {
    if (!turn) return;
    const updated = playMove(board, turn, position.row, position.col);
    setBoard(updated);
    setTurn(nextPlayer(updated, turn));
  }
  if (panel) {
    return <GamePanel board={board} turn={turn} moves={moves} blackName="Alex" whiteName="Jamie"
      playerColor={1} status={turn ? t("toMove", { color: t(turn === 1 ? "black" : "white") }) : t("gameOver")}
      onMove={move} onNewGame={() => { setBoard(createBoard()); setTurn(1); }} />;
  }
  return <OthelloBoard board={board} moves={moves} disabled={!turn} onMove={move} />;
}

export const Board: Story = { name: "OthelloBoard", render: () => <BoardDemo /> };
export const Panel: Story = { name: "GamePanel", render: () => <BoardDemo panel /> };
