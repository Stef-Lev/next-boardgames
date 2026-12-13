import { useState } from "react";
import { useTranslations } from "next-intl";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { fn } from "storybook/test";
import Brand from "../../components/connect-4/Brand/Brand";
import Disc from "../../components/connect-4/Disc/Disc";
import GameBoard from "../../components/connect-4/GameBoard/GameBoard";
import GamePanel from "../../components/connect-4/GamePanel/GamePanel";
import InfoCard from "../../components/connect-4/InfoCard/InfoCard";
import PageCard from "../../components/connect-4/PageCard/PageCard";
import PlayerCard from "../../components/connect-4/PlayerCard/PlayerCard";
import { newGame, playMove } from "../../lib/connect-4/connect4";

const meta = {
  title: "Games/Connect 4/Components",
  parameters: { layout: "fullscreen" },
  decorators: [
    (Story) => (
      <div style={{ minHeight: "100vh", padding: "var(--ui-space-24)", background: "var(--ui-color-background)", color: "var(--ui-color-text)", fontFamily: "var(--ui-font-body)" }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

function BoardDemo({ panel = false }: { panel?: boolean }) {
  const t = useTranslations("connect4.examples");
  const gameText = useTranslations("connect4");
  const [game, setGame] = useState(newGame);
  const disabled = game.winner !== null || game.draw;
  const move = (column: number) => setGame((current) => playMove(current, column));
  if (panel) {
    return <GamePanel eyebrow={t("playTogether")} title={gameText("name")} status={t("chooseColumn")}
      game={game} names={["Alex", "Jamie"]} you={1} disabled={disabled}
      onMove={move} onNewGame={() => setGame(newGame())} onLeave={fn()} />;
  }
  return <GameBoard game={game} disabled={disabled} onMove={move} />;
}

function InformationDemo({ page = false }: { page?: boolean }) {
  const t = useTranslations("connect4.examples");
  const gameText = useTranslations("connect4");
  return page
    ? <PageCard eyebrow={t("howToPlay")} title={gameText("name")} intro={t("intro")}>{t("instructions")}</PageCard>
    : <InfoCard eyebrow={t("howToPlay")} title={t("takeTurns")}>{t("drop")}</InfoCard>;
}

export const Branding: Story = { name: "Brand", render: () => <Brand /> };
export const Discs: Story = {
  name: "Disc",
  render: () => <div style={{ display: "flex", gap: "var(--ui-space-12)" }}>
    <span style={{ width: 48, height: 48 }}><Disc color={1} /></span>
    <span style={{ width: 48, height: 48 }}><Disc color={2} /></span>
  </div>,
};
export const Board: Story = { name: "GameBoard", render: () => <BoardDemo /> };
export const Panel: Story = { name: "GamePanel", render: () => <BoardDemo panel /> };
export const Information: Story = {
  name: "InfoCard",
  render: () => <InformationDemo />,
};
export const InformationPage: Story = {
  name: "PageCard",
  render: () => <InformationDemo page />,
};
export const Player: Story = {
  name: "PlayerCard",
  render: () => <PlayerCard color={1} name="Alex" isYou active />,
};
