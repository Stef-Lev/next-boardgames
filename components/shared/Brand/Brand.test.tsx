// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import Brand from "./Brand";

afterEach(cleanup);

it("renders supplied branding, link destination, and optional page heading", () => {
  const { rerender } = render(<Brand name="Yahtzee" caption="THE DICE GAME" logoSrc="/images/yahtzee/logo.svg"
    href="/yahtzee" ariaLabel="Yahtzee home" titleAs="h1" responsive="compact" />);
  const link = screen.getByRole("link", { name: "Yahtzee home" });
  expect(link.getAttribute("href")).toBe("/yahtzee");
  expect(within(link).getByRole("heading", { name: "Yahtzee.", level: 1 })).toBeTruthy();
  expect(within(link).getByText("THE DICE GAME")).toBeTruthy();
  expect(link.querySelector("img")?.getAttribute("alt")).toBe("");
  expect(link.querySelector("img")?.getAttribute("src")).toContain("yahtzee");

  rerender(<Brand name="Battleship" caption="THE NAVAL CLASSIC" logoSrc="/images/battleship/logo.svg" />);
  expect(screen.getByRole("link").getAttribute("href")).toBe("/");
  expect(screen.getByText("THE NAVAL CLASSIC")).toBeTruthy();
  expect(screen.queryByRole("heading")).toBeNull();
  expect(screen.getByRole("link").querySelector("img")?.getAttribute("src")).toContain("battleship");
});
