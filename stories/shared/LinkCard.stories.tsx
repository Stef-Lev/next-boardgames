import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { faRobot } from "@fortawesome/free-solid-svg-icons";
import LinkCard from "../../components/shared/LinkCard/LinkCard";

const meta = {
  title: "Main elements/Cards/Link card",
  component: LinkCard,
  parameters: { layout: "centered" },
  args: {
    href: "/yahtzee/single",
    aboveTitle: "JUST YOU & THE CPU",
    title: "Play solo",
    subtitle: "Put your strategy to the test against the CPU.",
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
