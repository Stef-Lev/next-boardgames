import { useState } from "react";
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
  const [game, setGame] = useState(newGame);
  const finished = isGameOver(game);
  return (
    <GameBoard game={game} scoreGame={game} canPlay={!finished} finished={finished} completionMessage="Game complete"
      singlePlayer instructions="Roll up to three times, then choose a score."
      onRoll={() => setGame((current) => roll(current, [1, 2, 3, 4, 5]))}
      onHold={(id) => setGame((current) => toggleHold(current, id))}
      onScore={(category) => setGame((current) => score(current, category))}
      onReset={() => setGame(newGame())} />
  );
}

function CelebrationDemo() {
  const [game, setGame] = useState(newGame);
  return (
    <>
      <button type="button" onClick={() => setGame(roll(newGame(), [6, 6, 6, 6, 6]))}>Roll a Yahtzee</button>
      <YahtzeeCelebration game={game} />
    </>
  );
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
  render: () => (
    <div style={{ maxWidth: 400 }}>
      <ScoreItem title="Ones" value={3} />
      <ScoreItem title="Chance" value={null} preview={15} onSelect={fn()} />
      <ScoreItem title="Total" value={42} variant="total" />
    </div>
  ),
};
export const ScoreRules: Story = {
  name: "ScoreRuleList",
  render: () => <ScoreRuleList items={[
    { category: "fullHouse", label: "Full house", explanation: "Three of one number and two of another." },
    { icon: "bonus", label: "Upper bonus", explanation: "Score at least 63 in the upper section." },
  ]} />,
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
  render: () => <SelectionCard number="01" title="Play solo" description="Play at your own pace." onClick={fn()} />,
};
export const Steps: Story = {
  name: "Stepper",
  render: () => <Stepper ariaLabel="Game setup" currentStep="mode" steps={[
    { id: "mode", label: "Choose mode" }, { id: "play", label: "Play" }, { id: "finish", label: "Results" },
  ]} />,
};
export const Tutorial: Story = {
  name: "TutorialCard",
  render: () => <TutorialCard aboveTitle="HOW TO PLAY" title="Roll the dice" mode="dark">
    Roll up to three times and hold the dice you want to keep.
  </TutorialCard>,
};
export const Celebration: Story = { name: "YahtzeeCelebration", render: () => <CelebrationDemo /> };
export const Solo: Story = { name: "SoloGame", render: () => <SoloGame /> };
export const Cpu: Story = { name: "CpuGame", render: () => <CpuGame difficulty="easy" onChangeDifficulty={fn()} /> };
