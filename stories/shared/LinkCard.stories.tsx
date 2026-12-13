import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { faRobot } from "@fortawesome/free-solid-svg-icons";
import LinkCard from "../../components/shared/LinkCard/LinkCard";
import { messages } from "../../i18n/messages";

const meta = {
  title: "Main elements/Cards/Link card",
  component: LinkCard,
  parameters: { layout: "centered" },
  args: {
    href: "/yahtzee/single",
    aboveTitle: messages.shared.examples.linkEyebrow,
    title: messages.shared.examples.linkTitle,
    subtitle: messages.shared.examples.linkSubtitle,
    orderNumber: "01",
  },
} satisfies Meta<typeof LinkCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Dark: Story = {
  args: { mode: "dark" },
};

export const Light: Story = {
  args: { mode: "light" },
};

export const Icon: Story = {
  args: { mode: "dark", orderNumber: undefined, icon: faRobot },
};
