// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, expect, it, vi } from "vitest";
import Die from "../components/yahtzee/Die/Die";
import GameBoard from "../components/yahtzee/GameBoard/GameBoard";
import OthelloBoard from "../components/othello/OthelloBoard/OthelloBoard";
import { createBoard } from "../lib/othello/othello";
import { newGame } from "../lib/yahtzee/yahtzee";
import { defaultLocale, messages } from "./messages";

afterEach(cleanup);

it("uses provider messages and interpolates dynamic accessible labels", () => {
  const overrides = {
    ...messages,
    yahtzee: {
      ...messages.yahtzee,
      die: { ...messages.yahtzee.die, held: "Held value {value} on die {number}" },
    },
    othello: {
      ...messages.othello,
      board: { ...messages.othello.board, cell: "{state} at {row}/{column}", black: "dark piece" },
    },
  };
  render(
    <NextIntlClientProvider locale={defaultLocale} messages={overrides} onError={(error) => { throw error; }}>
      <Die die={{ id: 1, value: 5, held: true, rollId: 1 }} disabled={false} onToggle={vi.fn()} />
      <OthelloBoard board={createBoard()} moves={[]} onMove={vi.fn()} />
    </NextIntlClientProvider>,
  );
  expect(screen.getByRole("button", { name: "Held value 5 on die 2" })).toBeTruthy();
  expect(screen.getByRole("gridcell", { name: "dark piece at 4/5" })).toBeTruthy();
});

it("renders rich score messages without losing the score emphasis", () => {
  const game = newGame();
  const html = renderToStaticMarkup(
    <NextIntlClientProvider locale={defaultLocale} messages={messages} onError={(error) => { throw error; }}>
      <GameBoard game={game} scoreGame={game} canPlay={false} finished completionMessage="Game complete"
        instructions="" onRoll={vi.fn()} onHold={vi.fn()} onScore={vi.fn()} />
    </NextIntlClientProvider>,
  );
  expect(html).toContain("<strong>0</strong> points");
});
