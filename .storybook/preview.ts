import type { Preview } from "@storybook/nextjs-vite";
import { createElement } from "react";
import { NextIntlClientProvider } from "next-intl";
import { defaultLocale, messages } from "../i18n/messages";
import "../ui/tokens.css";
import "./preview.css";

const preview: Preview = {
  decorators: [
    (Story) => createElement(NextIntlClientProvider, { locale: defaultLocale, messages }, createElement(Story)),
  ],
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
