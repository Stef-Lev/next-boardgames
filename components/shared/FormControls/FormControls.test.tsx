// @vitest-environment jsdom
import { useState } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import Select from "./Select";
import TextField from "./TextField";

beforeAll(() => {
  if (!globalThis.CSS) {
    vi.stubGlobal("CSS", { escape: (value: string) => value.replace(/[^a-zA-Z0-9_-]/g, "\\$&") });
  }
});
afterEach(cleanup);
afterAll(() => vi.unstubAllGlobals());

describe("shared form controls", () => {
  it("associates the text field with its label, hint, and validation message", () => {
    const markup = renderToStaticMarkup(
      <TextField id="player" label="Player name" hint="Visible to your opponent."
        error="Enter a name." aria-describedby="external-help" required />,
    );

    expect(markup).toContain('for="player"');
    expect(markup).toContain('aria-invalid="true"');
    expect(markup).toContain('aria-describedby="external-help player-hint player-error"');
    expect(markup).toContain('id="player-hint"');
    expect(markup).toContain('id="player-error"');
  });

  it("selects an option with the keyboard and submits the controlled value", () => {
    const changed = vi.fn();
    function Example() {
      const [game, setGame] = useState("othello");
      return <form data-testid="form">
        <Select label="Game" name="game" value={game} hint="Choose a game" onChange={(value) => {
          setGame(value);
          changed(value);
        }} options={[
          { value: "othello", label: "Othello" },
          { value: "yahtzee", label: "Yahtzee" },
        ]} />
      </form>;
    }

    render(<Example />);
    const trigger = screen.getByRole("button", { name: /Game/ });
    expect(trigger.textContent).toContain("Othello");
    fireEvent.keyDown(trigger, { key: "ArrowDown" });
    const option = screen.getByRole("option", { name: "Yahtzee" });
    option.focus();
    fireEvent.keyDown(option, { key: "Enter" });
    expect(changed).toHaveBeenCalledWith("yahtzee");
    expect(trigger.textContent).toContain("Yahtzee");
    expect(new FormData(screen.getByTestId("form") as HTMLFormElement).get("game")).toBe("yahtzee");
  });

  it("submits text entered into the styled field", () => {
    render(<form data-testid="form"><TextField label="Player" name="player" /></form>);
    fireEvent.change(screen.getByRole("textbox", { name: "Player" }), { target: { value: "Alex" } });
    expect(new FormData(screen.getByTestId("form") as HTMLFormElement).get("player")).toBe("Alex");
  });

  it("exposes validation on an unselected required select", () => {
    render(<><span id="external-help">Additional help.</span>
      <Select label="Game" required hint="Choose carefully." error="Choose a game." placeholder="Choose one"
        aria-describedby="external-help" options={[{ value: "othello", label: "Othello" }]} />
    </>);

    const trigger = screen.getByRole("button", { name: /Game/ });
    const describedBy = trigger.getAttribute("aria-describedby") ?? "";
    expect(describedBy.split(" ")).toContain(screen.getByText("Choose a game.").id);
    expect(describedBy.split(" ")).toContain(screen.getByText("Choose carefully.").id);
    expect(describedBy.split(" ")).toContain("external-help");
    expect(trigger.textContent).toContain("Choose one");
  });

  it("prevents opening a disabled select", () => {
    render(<Select label="Game" disabled options={[{ value: "othello", label: "Othello" }]} />);
    const trigger = screen.getByRole("button", { name: /Game/ });
    expect(trigger.hasAttribute("disabled")).toBe(true);
    fireEvent.click(trigger);
    expect(screen.queryByRole("listbox")).toBeNull();
  });
});
