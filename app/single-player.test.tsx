// @vitest-environment jsdom
import { act, cleanup, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { render } from "../test-utils/intl";
import Home from "./page";
import Yahtzee from "./yahtzee/single/page";
import Othello from "./othello/single/page";
import Connect4 from "./connect-4/single/page";
import Battleship from "./battleship/single/page";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));

beforeEach(() => {
  const storage = new Map<string, string>();
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => storage.set(key, value),
    removeItem: (key: string) => storage.delete(key),
    clear: () => storage.clear(),
  });
  Object.defineProperty(Element.prototype, "getAnimations", { configurable: true, value: () => [] });
  vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue(undefined);
  vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
  vi.stubGlobal("ResizeObserver", class {
    observe() {}
    disconnect() {}
  });
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  Reflect.deleteProperty(Element.prototype, "getAnimations");
});

it("links each game to its single-player and multiplayer routes", () => {
  render(<Home />);
  const games = [["Yahtzee", "yahtzee"], ["Othello", "othello"], ["Battleship", "battleship"], ["Connect 4", "connect-4"]];
  for (const [index, [name, path]] of games.entries()) {
    const card = within(screen.getAllByRole("article")[index]);
    const singlePlayer = card.getByRole("link", { name: `Play ${name} single player` });
    const multiplayer = card.getByRole("link", { name: `Play ${name} multiplayer` });
    expect(singlePlayer.getAttribute("href")).toBe(`/${path}/single`);
    expect(singlePlayer.textContent).toBe("Single player");
    expect(multiplayer.getAttribute("href")).toBe(`/${path}/multi`);
    expect(multiplayer.textContent).toBe("Multiplayer");
  }
});

it("starts Yahtzee solo and CPU modes", () => {
  const { unmount } = render(<Yahtzee />);
  fireEvent.click(screen.getByRole("button", { name: /Just you/ }));
  expect(screen.getByRole("button", { name: "Roll dice" })).toBeTruthy();
  unmount();
  render(<Yahtzee />);
  fireEvent.click(screen.getByRole("button", { name: /Against CPU/ }));
  fireEvent.click(screen.getByRole("button", { name: /Medium/ }));
  expect(screen.getByText("Medium CPU")).toBeTruthy();
});

it("starts Othello with the CPU moving first when white is selected", () => {
  vi.useFakeTimers();
  render(<Othello />);
  fireEvent.click(screen.getByRole("button", { name: /White/ }));
  fireEvent.click(screen.getByRole("button", { name: /Easy/ }));
  expect(screen.queryByText("The CPU is considering its move…")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Start game" }));
  expect(screen.queryByText("HOW TO WIN")).toBeNull();
  expect(screen.getByText("The CPU is considering its move…")).toBeTruthy();
  act(() => vi.advanceTimersByTime(550));
  expect(screen.getByText("Your turn — you're playing White.")).toBeTruthy();
  expect(screen.getAllByRole("gridcell", { name: /legal move/ }).some((cell) => !(cell as HTMLButtonElement).disabled)).toBe(true);
});

it("plays a human and CPU turn in Connect 4", () => {
  vi.useFakeTimers();
  render(<Connect4 />);
  fireEvent.click(screen.getByRole("button", { name: "Start game" }));
  fireEvent.click(screen.getByRole("button", { name: "Drop disc in column 1" }));
  expect(screen.getByText("The CPU is thinking…")).toBeTruthy();
  act(() => vi.advanceTimersByTime(450));
  expect(screen.getByText("Your turn. Drop a Red disc.")).toBeTruthy();
  expect(screen.getByRole("button", { name: /Row 6, column 1: red/ })).toBeTruthy();
});

it("starts a new Connect 4 match without changing the selected color", () => {
  vi.useFakeTimers();
  render(<Connect4 />);
  fireEvent.click(screen.getByRole("button", { name: /Yellow/ }));
  fireEvent.click(screen.getByRole("button", { name: "Start game" }));
  fireEvent.click(screen.getByRole("button", { name: "New game" }));

  expect(screen.getByText("YELLOW · YOU")).toBeTruthy();
  expect(screen.getByText("The CPU is thinking…")).toBeTruthy();
  expect(screen.getAllByRole("button", { name: /empty/ })).toHaveLength(42);
});

it("sets up a random Battleship fleet and fires at the enemy", () => {
  render(<Battleship />);
  fireEvent.click(screen.getByRole("button", { name: /Medium/ }));
  const continueToFleet = screen.getByRole("button", { name: "Start battle" }) as HTMLButtonElement;
  expect(continueToFleet.disabled).toBe(false);
  fireEvent.click(continueToFleet);
  const start = screen.getByRole("button", { name: "Start battle" }) as HTMLButtonElement;
  expect(start.disabled).toBe(true);
  fireEvent.click(screen.getByRole("button", { name: "Random fleet" }));
  expect(start.disabled).toBe(false);
  fireEvent.click(start);
  const board = screen.getByRole("group", { name: "Enemy waters" });
  fireEvent.click(within(board).getByRole("button", { name: "A1" }));
  expect(within(board).getByRole("button", { name: /A1, (hit|miss)/ })).toBeTruthy();
});
