import type { ReactNode } from "react";
import { render as testingLibraryRender } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { defaultLocale, messages } from "../i18n/messages";

export function IntlProvider({ children }: { children: ReactNode }) {
  return <NextIntlClientProvider locale={defaultLocale} messages={messages} onError={(error) => { throw error; }}>
    {children}
  </NextIntlClientProvider>;
}

export function render(ui: ReactNode) {
  return testingLibraryRender(ui, { wrapper: IntlProvider });
}
