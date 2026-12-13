import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { fn } from "storybook/test";
import Button, { ButtonLink } from "../../components/shared/Button/Button";
import ErrorPage from "../../components/shared/ErrorPage/ErrorPage";
import { messages } from "../../i18n/messages";

const meta = {
  title: "Main elements/Pages/Error page",
  component: ErrorPage,
  parameters: { layout: "fullscreen" },
  argTypes: { actions: { control: false } },
} satisfies Meta<typeof ErrorPage>;

export default meta;
type Story = StoryObj<typeof meta>;

export const NotFound: Story = {
  name: "404 - Page not found",
  args: {
    code: 404,
    title: messages.shared.error.notFoundTitle,
    description: messages.shared.error.notFoundDescription,
    actions: <ButtonLink href="/">{messages.shared.error.home}</ButtonLink>,
  },
};

export const ServerError: Story = {
  name: "500 - Something went wrong",
  args: {
    code: 500,
    title: messages.shared.error.serverTitle,
    description: messages.shared.error.serverDescription,
    actions: <><Button onClick={fn()}>{messages.shared.error.retry}</Button><ButtonLink href="/" variant="secondary">{messages.shared.error.home}</ButtonLink></>,
  },
};
