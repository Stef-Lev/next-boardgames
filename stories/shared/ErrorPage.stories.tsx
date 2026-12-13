import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { fn } from "storybook/test";
import Button, { ButtonLink } from "../../components/shared/Button/Button";
import ErrorPage from "../../components/shared/ErrorPage/ErrorPage";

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
    title: "This page is off the board.",
    description: "We couldn't find the page you're looking for. Head home and choose your next game.",
    actions: <ButtonLink href="/">Back to home</ButtonLink>,
  },
};

export const ServerError: Story = {
  name: "500 - Something went wrong",
  args: {
    code: 500,
    title: "Something went wrong.",
    description: "We couldn't load this page. Please try again or return to the home page.",
    actions: <><Button onClick={fn()}>Try again</Button><ButtonLink href="/" variant="secondary">Back to home</ButtonLink></>,
  },
};
