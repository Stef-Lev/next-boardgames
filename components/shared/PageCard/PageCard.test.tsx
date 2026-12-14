// @vitest-environment jsdom
import { cleanup, screen, within } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { render } from "../../../test-utils/intl";
import PageCard from "./PageCard";

afterEach(cleanup);

it("renders game content and supports a custom back destination and label", () => {
  const { rerender } = render(<PageCard eyebrow="HOW TO PLAY" title={<>Connect <em>4</em></>} intro="Take turns.">
    <ol><li>Drop a disc.</li></ol>
  </PageCard>);
  expect(screen.getByRole("link", { name: "Back to home" }).getAttribute("href")).toBe("/");
  expect(screen.getByRole("heading", { name: "Connect 4", level: 1 })).toBeTruthy();
  expect(within(screen.getByRole("list")).getByText("Drop a disc.")).toBeTruthy();
  expect(screen.getByText("Take turns.")).toBeTruthy();

  rerender(<PageCard eyebrow="RULES" title="Yahtzee" intro="Roll dice." backHref="/yahtzee" backLabel="Back to Yahtzee">
    <p>Keep your dice.</p>
  </PageCard>);
  expect(screen.getByRole("link", { name: "Back to Yahtzee" }).getAttribute("href")).toBe("/yahtzee");
  expect(screen.getByRole("heading", { name: "Yahtzee", level: 1 })).toBeTruthy();
  expect(screen.getByText("Keep your dice.")).toBeTruthy();
});
