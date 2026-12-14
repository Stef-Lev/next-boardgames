import { useTranslations } from "next-intl";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import TutorialCard from "../../components/shared/TutorialCard/TutorialCard";
import ScoreRuleList from "../../components/yahtzee/ScoreRuleList/ScoreRuleList";
import styles from "./TutorialCard.stories.module.css";

const meta = {
  title: "Main elements/Tutorial card",
  parameters: { layout: "fullscreen" },
  decorators: [
    (Story) => <div className={styles.page}><Story /></div>,
  ],
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

function YahtzeeDemo() {
  const examples = useTranslations("yahtzee.examples");
  const scores = useTranslations("yahtzee.scores");
  return <TutorialCard aboveTitle={examples("howToPlay")} title={examples("rollDice")} mode="light">
    <ScoreRuleList items={[
      { category: "fullHouse", label: scores("fullHouse"), explanation: examples("fullHouse") },
      { icon: "bonus", label: examples("upperBonus"), explanation: examples("bonusExplanation") },
    ]} />
  </TutorialCard>;
}

function OthelloDemo() {
  const t = useTranslations("othello.panel");
  return <TutorialCard aboveTitle={t("rulesEyebrow")} title={<>{t("rulesTitleFirst")}<br />{t("rulesTitleSecond")}</>}>
    <ol className={styles.steps}>
      <li>{t("rule1")}</li>
      <li>{t("rule2")}</li>
      <li>{t("rule3")}</li>
    </ol>
  </TutorialCard>;
}

function ConnectFourDemo() {
  const t = useTranslations("connect4.examples");
  return <TutorialCard as="aside" aboveTitle={t("howToPlay")} title={t("takeTurns")}>{t("drop")}</TutorialCard>;
}

function BattleshipDemo() {
  const t = useTranslations("battleship.fleet");
  return <TutorialCard title={t("fleetTitle")}>
    <p>{t("instructions")}</p>
  </TutorialCard>;
}

export const Yahtzee: Story = { name: "Yahtzee - score rules", render: () => <YahtzeeDemo /> };
export const Othello: Story = { name: "Othello - steps", render: () => <OthelloDemo /> };
export const ConnectFour: Story = { name: "Connect 4 - text", render: () => <ConnectFourDemo /> };
export const Battleship: Story = { name: "Battleship - no above title", render: () => <BattleshipDemo /> };
