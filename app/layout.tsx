import type { Metadata } from "next";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getTranslations } from "next-intl/server";
import "@fortawesome/fontawesome-svg-core/styles.css";
import OfflineSupport from "./OfflineSupport";
import "../ui/tokens.css";
import "./globals.css";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("shared.metadata");
  return { title: t("title"), description: t("description") };
}

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const locale = await getLocale();
  return (
    <html lang={locale}>
      <body><NextIntlClientProvider>{children}<OfflineSupport /></NextIntlClientProvider></body>
    </html>
  );
}
