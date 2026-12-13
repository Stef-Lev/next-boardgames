import type { Preview } from "@storybook/nextjs-vite";
import "../ui/tokens.css";
import "../app/globals.css";

const preview: Preview = {
  parameters: {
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
