import type { Metadata } from "next";
import "../ui/tokens.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "Board Games",
  description: "A home for your favorite board games.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
