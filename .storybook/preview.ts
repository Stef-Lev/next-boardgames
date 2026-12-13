import type { Preview } from "@storybook/nextjs-vite";
import "../ui/tokens.css";
import "./preview.css";

const preview: Preview = {
  parameters: {
    nextjs: { appDirectory: true },
    a11y: { test: "error" },
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },
    options: {
      storySort: { order: ["Main elements", "Games"] },
    },
  },
};

export default preview;
