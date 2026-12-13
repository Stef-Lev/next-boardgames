import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import AudioSettings from "../../components/shared/AudioSettings/AudioSettings";
import ColorPicker from "../../components/shared/ColorPicker/ColorPicker";
import GameResult from "../../components/shared/GameResult/GameResult";
import StrategyTip from "../../components/shared/StrategyTip/StrategyTip";
import Disc from "../../components/connect-4/Disc/Disc";

const meta = {
  title: "Main elements/Game controls",
  parameters: { layout: "fullscreen" },
  decorators: [
    (Story) => <div style={{ minHeight: "100vh", padding: "var(--ui-space-24)", background: "var(--ui-color-background)", color: "var(--ui-color-text)", fontFamily: "var(--ui-font-body)" }}><Story /></div>,
  ],
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

function AudioDemo({ gameName, gameCaption, logoSrc }: { gameName: string; gameCaption: string; logoSrc: string }) {
  const [preferences, setPreferences] = useState({ music: 20, effects: 100, lastMusic: 20, lastEffects: 100 });
  function change(kind: "music" | "effects", volume: number) {
    setPreferences((current) => kind === "music"
      ? { ...current, music: volume, lastMusic: volume || current.lastMusic }
      : { ...current, effects: volume, lastEffects: volume || current.lastEffects });
  }
  return <AudioSettings gameName={gameName} gameCaption={gameCaption} logoSrc={logoSrc}
    musicVolume={preferences.music} effectsVolume={preferences.effects}
    onMusicVolumeChange={(volume) => change("music", volume)} onEffectsVolumeChange={(volume) => change("effects", volume)}
    onToggleMusicMute={() => change("music", preferences.music ? 0 : preferences.lastMusic)}
    onToggleEffectsMute={() => change("effects", preferences.effects ? 0 : preferences.lastEffects)} />;
}

function ColorDemo({ game }: { game: "othello" | "connect-4" }) {
  const [value, setValue] = useState<1 | 2>(1);
  const options = game === "othello" ? [
    { value: 1 as const, name: "Black", hint: "You move first", icon: <span style={{ display: "block", width: "100%", height: "100%", borderRadius: "50%", background: "radial-gradient(circle at 35% 28%, #4b5354, #101719 70%)" }} /> },
    { value: 2 as const, name: "White", hint: "You move second", icon: <span style={{ display: "block", width: "100%", height: "100%", borderRadius: "50%", background: "radial-gradient(circle at 35% 28%, #fffef5, #d6d4c8 80%)" }} /> },
  ] : [
    { value: 1 as const, name: "Red", hint: "You move first", icon: <Disc color={1} /> },
    { value: 2 as const, name: "Yellow", hint: "You move second", icon: <Disc color={2} /> },
  ];
  return <ColorPicker label="Choose your color" value={value} onChange={setValue} options={options} />;
}

export const AudioYahtzee: Story = { name: "Audio settings - Yahtzee", render: () => <AudioDemo gameName="Yahtzee" gameCaption="THE CLASSIC DICE GAME" logoSrc="/images/yahtzee/logo.svg" /> };
export const AudioOthello: Story = { name: "Audio settings - Othello", render: () => <AudioDemo gameName="Othello" gameCaption="THE STRATEGY CLASSIC" logoSrc="/images/othello/logo.svg" /> };
export const AudioConnectFour: Story = { name: "Audio settings - Connect 4", render: () => <AudioDemo gameName="Connect 4" gameCaption="THE FOUR-IN-A-ROW CLASSIC" logoSrc="/images/connect-4/logo.svg" /> };
export const AudioBattleship: Story = { name: "Audio settings - Battleship", render: () => <AudioDemo gameName="Battleship" gameCaption="THE NAVAL STRATEGY CLASSIC" logoSrc="/images/battleship/logo.svg" /> };
export const ColorOthello: Story = { name: "Color picker - Othello", render: () => <ColorDemo game="othello" /> };
export const ColorConnectFour: Story = { name: "Color picker - Connect 4", render: () => <ColorDemo game="connect-4" /> };
export const Result: Story = {
  name: "Game result",
  render: () => <div style={{ display: "grid", gap: 16 }}>
    <div style={{ position: "relative", height: 160 }}><GameResult outcome="win" /></div>
    <div style={{ position: "relative", height: 160 }}><GameResult outcome="lose" /></div>
    <div style={{ position: "relative", height: 160 }}><GameResult outcome="draw" /></div>
    <div style={{ position: "relative", height: 160 }}><GameResult title="Game complete"><p><strong>250</strong> points</p></GameResult></div>
  </div>,
};
export const Tip: Story = {
  name: "Strategy tip",
  render: () => <StrategyTip number="01" title="Plan ahead" description="Look for your next opportunity." />,
};
