// @vitest-environment jsdom
import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import { afterAll, afterEach, beforeAll, expect, it } from "vitest";
import { render } from "../test-utils/intl";
import Home from "./page";

const showModal = Object.getOwnPropertyDescriptor(HTMLDialogElement.prototype, "showModal");
const close = Object.getOwnPropertyDescriptor(HTMLDialogElement.prototype, "close");

beforeAll(() => {
  Object.defineProperty(HTMLDialogElement.prototype, "showModal", {
    configurable: true,
    value(this: HTMLDialogElement) { this.setAttribute("open", ""); },
  });
  Object.defineProperty(HTMLDialogElement.prototype, "close", {
    configurable: true,
    value(this: HTMLDialogElement) { this.removeAttribute("open"); },
  });
});

afterEach(cleanup);
afterAll(() => {
  if (showModal) Object.defineProperty(HTMLDialogElement.prototype, "showModal", showModal);
  else Reflect.deleteProperty(HTMLDialogElement.prototype, "showModal");
  if (close) Object.defineProperty(HTMLDialogElement.prototype, "close", close);
  else Reflect.deleteProperty(HTMLDialogElement.prototype, "close");
});

it.each([
  ["Yahtzee", "Roll five of a kind again?", "Dice combinations"],
  ["Othello", "Plan for the endgame", "Finish with the most discs"],
  ["Connect 4", "Mind the space above", "Connect four"],
  ["Battleship", "Play online", "3. Sink the fleet"],
])("opens %s instructions without navigating and closes them", (game, firstSection, secondSection) => {
  const originalUrl = window.location.href;
  render(<Home />);
  const trigger = screen.getByRole("button", { name: `How to play ${game}` });
  fireEvent.click(trigger);
  const dialog = screen.getByRole("dialog", { name: `How to play ${game}` });
  expect(within(dialog).getByRole("heading", { name: firstSection })).toBeTruthy();
  expect(within(dialog).getByRole("heading", { name: secondSection })).toBeTruthy();
  expect(window.location.href).toBe(originalUrl);
  fireEvent.click(within(dialog).getByRole("button", { name: "Close dialog" }));
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(document.activeElement).toBe(trigger);
});

it("closes instructions with Escape and returns focus", () => {
  render(<Home />);
  const trigger = screen.getByRole("button", { name: "How to play Yahtzee" });
  fireEvent.click(trigger);
  const dialog = screen.getByRole("dialog", { name: "How to play Yahtzee" });
  expect(within(dialog).getByText("After scoring 50 in Yahtzee, each extra five-of-a-kind earns 100 points.")).toBeTruthy();
  fireEvent.keyDown(dialog, { key: "Escape" });
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(document.activeElement).toBe(trigger);
});
