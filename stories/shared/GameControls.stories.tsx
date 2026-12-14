import { useState } from "react";
import { useTranslations } from "next-intl";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import AudioSettings from "../../components/shared/AudioSettings/AudioSettings";
import Brand from "../../components/shared/Brand/Brand";
import ColorPicker from "../../components/shared/ColorPicker/ColorPicker";
import GameResult from "../../components/shared/GameResult/GameResult";
import RematchDialog from "../../components/shared/RematchDialog/RematchDialog";
import StrategyTip from "../../components/shared/StrategyTip/StrategyTip";
import Disc from "../../components/connect-4/Disc/Disc";
import { fn } from "storybook/test";

const meta = {
  title: "Main elements/Game controls",
  parameters: { layout: "fullscreen" },
  decorators: [
    (Story) => <div style={{ minHeight: "100vh", padding: "var(--ui-space-24)", background: "var(--ui-color-background)", color: "var(--ui-color-text)", fontFamily: "var(--ui-font-body)" }}><Story /></div>,
  ],
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

function BrandDemo({ game, logoSrc }: { game: "yahtzee" | "othello" | "connect4" | "battleship"; logoSrc: string }) {
  const t = useTranslations();
  return <Brand name={t(`${game}.name`)} caption={t(`${game}.caption`)} logoSrc={logoSrc} />;
}

function AudioDemo({ game, logoSrc }: { game: "yahtzee" | "othello" | "connect4" | "battleship"; logoSrc: string }) {
  const t = useTranslations();
  const [preferences, setPreferences] = useState({ music: 20, effects: 100, lastMusic: 20, lastEffects: 100 });
  function change(kind: "music" | "effects", volume: number) {
    setPreferences((current) => kind === "music"
      ? { ...current, music: volume, lastMusic: volume || current.lastMusic }
      : { ...current, effects: volume, lastEffects: volume || current.lastEffects });
  }
  return <AudioSettings gameName={t(`${game}.name`)} gameCaption={t(`${game}.caption`)} logoSrc={logoSrc}
    musicVolume={preferences.music} effectsVolume={preferences.effects}
    onMusicVolumeChange={(volume) => change("music", volume)} onEffectsVolumeChange={(volume) => change("effects", volume)}
    onToggleMusicMute={() => change("music", preferences.music ? 0 : preferences.lastMusic)}
    onToggleEffectsMute={() => change("effects", preferences.effects ? 0 : preferences.lastEffects)} />;
}

function ColorDemo({ game }: { game: "othello" | "connect-4" }) {
  const t = useTranslations("shared.colorPicker");
  const othello = useTranslations("othello.examples");
  const connect4 = useTranslations("connect4.examples");
  const [value, setValue] = useState<1 | 2>(1);
  const options = game === "othello" ? [
    { value: 1 as const, name: othello("black"), hint: t("first"), icon: <span style={{ display: "block", width: "100%", height: "100%", borderRadius: "50%", background: "radial-gradient(circle at 35% 28%, #4b5354, #101719 70%)" }} /> },
    { value: 2 as const, name: othello("white"), hint: t("second"), icon: <span style={{ display: "block", width: "100%", height: "100%", borderRadius: "50%", background: "radial-gradient(circle at 35% 28%, #fffef5, #d6d4c8 80%)" }} /> },
  ] : [
    { value: 1 as const, name: connect4("red"), hint: t("first"), icon: <Disc color={1} /> },
    { value: 2 as const, name: connect4("yellow"), hint: t("second"), icon: <Disc color={2} /> },
  ];
  return <ColorPicker label={t("label")} value={value} onChange={setValue} options={options} />;
}

export const AudioYahtzee: Story = { name: "Audio settings - Yahtzee", render: () => <AudioDemo game="yahtzee" logoSrc="/images/yahtzee/logo.svg" /> };
export const AudioOthello: Story = { name: "Audio settings - Othello", render: () => <AudioDemo game="othello" logoSrc="/images/othello/logo.svg" /> };
export const AudioConnectFour: Story = { name: "Audio settings - Connect 4", render: () => <AudioDemo game="connect4" logoSrc="/images/connect-4/logo.svg" /> };
export const AudioBattleship: Story = { name: "Audio settings - Battleship", render: () => <AudioDemo game="battleship" logoSrc="/images/battleship/logo.svg" /> };
export const BrandYahtzee: Story = { name: "Brand - Yahtzee", render: () => <BrandDemo game="yahtzee" logoSrc="/images/yahtzee/logo.svg" /> };
export const BrandOthello: Story = { name: "Brand - Othello", render: () => <BrandDemo game="othello" logoSrc="/images/othello/logo.svg" /> };
export const BrandConnectFour: Story = { name: "Brand - Connect 4", render: () => <BrandDemo game="connect4" logoSrc="/images/connect-4/logo.svg" /> };
export const BrandBattleship: Story = { name: "Brand - Battleship", render: () => <BrandDemo game="battleship" logoSrc="/images/battleship/logo.svg" /> };
export const ColorOthello: Story = { name: "Color picker - Othello", render: () => <ColorDemo game="othello" /> };
export const ColorConnectFour: Story = { name: "Color picker - Connect 4", render: () => <ColorDemo game="connect-4" /> };
function ResultDemo() {
  const t = useTranslations("yahtzee.board");
  const solo = useTranslations("yahtzee.solo");
  return <div style={{ display: "grid", gap: 16 }}>
    <div style={{ position: "relative", height: 160 }}><GameResult outcome="win" /></div>
    <div style={{ position: "relative", height: 160 }}><GameResult outcome="lose" /></div>
    <div style={{ position: "relative", height: 160 }}><GameResult outcome="draw" /></div>
    <div style={{ position: "relative", height: 160 }}><GameResult title={solo("complete")}><p>{t.rich("points", { total: 250, score: (chunks) => <strong>{chunks}</strong> })}</p></GameResult></div>
  </div>;
}
function TipDemo() {
  const t = useTranslations("shared.examples");
  return <StrategyTip number="01" title={t("tipTitle")} description={t("tipDescription")} />;
}
export const Result: Story = { name: "Game result", render: () => <ResultDemo /> };
export const Rematch: Story = {
  name: "Rematch dialog",
  render: () => <RematchDialog finished ownSuggested={false} otherSuggested={false}
    otherPlayerName="Alex" disabled={false} onSuggest={fn()} />,
};
export const RematchIncoming: Story = {
  name: "Rematch dialog - incoming",
  render: () => <RematchDialog finished ownSuggested={false} otherSuggested
    otherPlayerName="Alex" disabled={false} onSuggest={fn()} />,
};
export const RematchWaiting: Story = {
  name: "Rematch dialog - waiting",
  render: () => <RematchDialog finished ownSuggested otherSuggested={false}
    otherPlayerName="Alex" disabled={false} onSuggest={fn()} />,
};
export const Tip: Story = {
  name: "Strategy tip",
  render: () => <TipDemo />,
};
