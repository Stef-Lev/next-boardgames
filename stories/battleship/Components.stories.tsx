import { useState } from "react";
import { useTranslations } from "next-intl";
import { DndContext } from "@dnd-kit/core";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { fn } from "storybook/test";
import BoardPanel from "../../components/battleship/BoardPanel/BoardPanel";
import FleetPlacement from "../../components/battleship/FleetPlacement/FleetPlacement";
import FleetSetup from "../../components/battleship/FleetSetup/FleetSetup";
import SeaBoard from "../../components/battleship/SeaBoard/SeaBoard";
import ShipIcon from "../../components/battleship/ShipIcon/ShipIcon";
import { fire, type Board as BoardState, type Ship } from "../../lib/battleship/battleship";

const meta = {
  title: "Games/Battleship/Components",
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

const ships: Ship[] = [
  { name: "Carrier", length: 5, start: { row: 1, col: 1 }, orientation: "horizontal" },
  { name: "Destroyer", length: 2, start: { row: 4, col: 5 }, orientation: "vertical" },
];

function FleetDemo() {
  const [placed, setPlaced] = useState(ships);
  const [selected, setSelected] = useState<string | null>(null);
  return <DndContext><FleetPlacement ships={placed} selected={selected} dragged={null} cellSize={32}
    onSelect={setSelected} onReturn={(name) => setPlaced((current) => current.filter((ship) => ship.name !== name))} /></DndContext>;
}

function SetupDemo() {
  const t = useTranslations("battleship.examples");
  const [placed, setPlaced] = useState<Ship[]>([]);
  return <FleetSetup ships={placed} onChange={setPlaced} onReady={fn()}
    onReset={() => setPlaced([])} readyLabel={t("ready")} />;
}

function BoardDemo() {
  const t = useTranslations("battleship.examples");
  const [board, setBoard] = useState<BoardState>({ ships, shots: [] });
  return <DndContext><SeaBoard board={board} reveal={false} disabled={false}
    label={t("opponentBoard")} onSelect={(position) => setBoard((current) => fire(current, position))} /></DndContext>;
}

function PanelDemo() {
  const t = useTranslations("battleship.examples");
  const fleet = useTranslations("battleship.fleet");
  return <BoardPanel eyebrow={fleet("fleetEyebrow")} title={t("oceanGrid")} status={t("placeShips")}>
    <p>{t("boardContent")}</p>
  </BoardPanel>;
}

export const Panel: Story = {
  name: "BoardPanel",
  render: () => <PanelDemo />,
};
export const Fleet: Story = { name: "FleetPlacement", render: () => <FleetDemo /> };
export const Setup: Story = { name: "FleetSetup", render: () => <SetupDemo /> };
export const Board: Story = { name: "SeaBoard", render: () => <BoardDemo /> };
export const Ships: Story = {
  name: "ShipIcon",
  render: () => <div style={{ width: 240, height: 48 }}><ShipIcon name="Battleship" /></div>,
};
