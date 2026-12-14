import { useTranslations } from "next-intl";
import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import PageCard from "../../components/shared/PageCard/PageCard";

const meta = {
  title: "Main elements/Pages/Page card",
  parameters: { layout: "fullscreen" },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

function ConnectFourDemo() {
  const t = useTranslations("connect4.examples");
  const game = useTranslations("connect4");
  return <PageCard eyebrow={t("howToPlay")} title={game("name")} intro={t("intro")}>
    {t("instructions")}
  </PageCard>;
}

function YahtzeeDemo() {
  const t = useTranslations("yahtzee.examples");
  const game = useTranslations("yahtzee");
  return <PageCard eyebrow={t("howToPlay")} title={game("name")} intro={game("homeDescription")}>
    {t("tutorial")}
  </PageCard>;
}

export const ConnectFour: Story = { name: "Connect 4", render: () => <ConnectFourDemo /> };
export const Yahtzee: Story = { name: "Yahtzee", render: () => <YahtzeeDemo /> };
