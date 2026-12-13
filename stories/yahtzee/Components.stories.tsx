import { useState } from "react";
import { useTranslations } from "next-intl";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { fn } from "storybook/test";
import Die from "../../components/yahtzee/Die/Die";
import GameBoard from "../../components/yahtzee/GameBoard/GameBoard";
import MultiplayerScoreTable from "../../components/yahtzee/MultiplayerScoreTable/MultiplayerScoreTable";
import RematchDialog from "../../components/yahtzee/RematchDialog/RematchDialog";
import ScoreItem from "../../components/yahtzee/ScoreItem/ScoreItem";
import ScoreRuleList from "../../components/yahtzee/ScoreRuleList/ScoreRuleList";
import ScoreSymbol from "../../components/yahtzee/ScoreSymbol/ScoreSymbol";
import ScoreTable from "../../components/yahtzee/ScoreTable/ScoreTable";
import SelectionCard from "../../components/yahtzee/SelectionCard/SelectionCard";
import Stepper from "../../components/yahtzee/Stepper/Stepper";
import TutorialCard from "../../components/yahtzee/TutorialCard/TutorialCard";
import YahtzeeCelebration from "../../components/yahtzee/YahtzeeCelebration/YahtzeeCelebration";
import CpuGame from "../../components/yahtzee/CpuGame/CpuGame";
import SoloGame from "../../components/yahtzee/SoloGame/SoloGame";
import { categories, isGameOver, newGame, roll, score, scoreOptions, toggleHold } from "../../lib/yahtzee/yahtzee";

const meta = {
  title: "Games/Yahtzee/Components",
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

const exampleGame = roll(newGame(), [1, 2, 3, 4, 5]);

function DieDemo() {
  const [held, setHeld] = useState(false);
  return <Die die={{ id: 0, value: 5, held, rollId: 1 }} disabled={false} onToggle={() => setHeld(!held)} />;
}

function GameBoardDemo() {
  const t = useTranslations("yahtzee.examples");
  const solo = useTranslations("yahtzee.solo");
  const [game, setGame] = useState(newGame);
  const finished = isGameOver(game);
  return (
    <GameBoard game={game} scoreGame={game} canPlay={!finished} finished={finished} completionMessage={solo("complete")}
      singlePlayer instructions={t("instructions")}
      onRoll={() => setGame((current) => roll(current, [1, 2, 3, 4, 5]))}
      onHold={(id) => setGame((current) => toggleHold(current, id))}
      onScore={(category) => setGame((current) => score(current, category))}
      onReset={() => setGame(newGame())} />
  );
}

function CelebrationDemo() {
  const t = useTranslations("yahtzee.examples");
  const [game, setGame] = useState(newGame);
  return (
    <>
      <button type="button" onClick={() => setGame(roll(newGame(), [6, 6, 6, 6, 6]))}>{t("rollYahtzee")}</button>
      <YahtzeeCelebration game={game} />
    </>
  );
}

function ScoreItemsDemo() {
  const t = useTranslations("yahtzee.scores");
  const examples = useTranslations("yahtzee.examples");
  return <div style={{ maxWidth: 400 }}>
    <ScoreItem title={t("one")} value={3} />
    <ScoreItem title={t("chance")} value={null} preview={15} onSelect={fn()} />
    <ScoreItem title={examples("total")} value={42} variant="total" />
  </div>;
}

function ScoreRulesDemo() {
  const t = useTranslations("yahtzee.examples");
  const scores = useTranslations("yahtzee.scores");
  return <ScoreRuleList items={[
    { category: "fullHouse", label: scores("fullHouse"), explanation: t("fullHouse") },
    { icon: "bonus", label: t("upperBonus"), explanation: t("bonusExplanation") },
  ]} />;
}

function SelectionDemo() {
  const t = useTranslations("yahtzee.examples");
  return <SelectionCard number="01" title={t("playSolo")} description={t("soloDescription")} onClick={fn()} />;
}

function StepsDemo() {
  const t = useTranslations("yahtzee.examples");
  return <Stepper ariaLabel={t("setup")} currentStep="mode" steps={[
    { id: "mode", label: t("chooseMode") }, { id: "play", label: t("play") }, { id: "finish", label: t("results") },
  ]} />;
}

function TutorialDemo() {
  const t = useTranslations("yahtzee.examples");
  return <TutorialCard aboveTitle={t("howToPlay")} title={t("rollDice")} mode="dark">{t("tutorial")}</TutorialCard>;
}

export const DieStory: Story = { name: "Die", render: () => <DieDemo /> };
export const Board: Story = { name: "GameBoard", render: () => <GameBoardDemo /> };
export const MultiplayerScores: Story = {
  name: "MultiplayerScoreTable",
  render: () => <MultiplayerScoreTable ownPlayer={{ game: exampleGame }} opponent={{ game: newGame() }}
    options={scoreOptions(exampleGame)} onScore={fn()} />,
};
export const Rematch: Story = {
  name: "RematchDialog",
  render: () => <RematchDialog finished ownSuggested={false} otherSuggested={false}
    otherPlayerName="Alex" disabled={false} onSuggest={fn()} />,
};
export const ScoreItems: Story = {
  name: "ScoreItem",
  render: () => <ScoreItemsDemo />,
};
export const ScoreRules: Story = {
  name: "ScoreRuleList",
  render: () => <ScoreRulesDemo />,
};
export const ScoreSymbols: Story = {
  name: "ScoreSymbol",
  render: () => <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--ui-space-16)" }}>
    {categories.map((category) => <span key={category} title={category}><ScoreSymbol category={category} /></span>)}
  </div>,
};
export const Scorecard: Story = {
  name: "ScoreTable",
  render: () => <ScoreTable game={exampleGame} options={scoreOptions(exampleGame)} onScore={fn()} />,
};
export const Selection: Story = {
  name: "SelectionCard",
  render: () => <SelectionDemo />,
};
export const Steps: Story = {
  name: "Stepper",
  render: () => <StepsDemo />,
};
export const Tutorial: Story = {
  name: "TutorialCard",
  render: () => <TutorialDemo />,
};
export const Celebration: Story = { name: "YahtzeeCelebration", render: () => <CelebrationDemo /> };
export const Solo: Story = { name: "SoloGame", render: () => <SoloGame /> };
export const Cpu: Story = { name: "CpuGame", render: () => <CpuGame difficulty="easy" onChangeDifficulty={fn()} /> };
