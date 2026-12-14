// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import TutorialCard from "./TutorialCard";

afterEach(cleanup);

describe("shared tutorial card", () => {
  it("renders a title and plain text without an above title", () => {
    const { container } = render(<TutorialCard title="How to play">Roll the dice.</TutorialCard>);
    expect(screen.getByRole("heading", { name: "How to play", level: 2 })).toBeTruthy();
    expect(screen.getByText("Roll the dice.")).toBeTruthy();
    expect(container.querySelector("p")).toBeNull();
  });

  it("renders an optional above title, structured children and an interactive child", () => {
    const onClick = vi.fn();
    render(<TutorialCard as="aside" mode="light" aboveTitle="YOUR TURN" title={<>Roll <em>and score</em></>} className="custom-card">
      <dl><dt>Ones</dt><dd>Add the ones.</dd></dl>
      <button type="button" onClick={onClick}>Next</button>
    </TutorialCard>);
    const card = screen.getByRole("complementary");
    expect(card.classList.contains("custom-card")).toBe(true);
    expect(within(card).getByText("YOUR TURN")).toBeTruthy();
    expect(within(card).getByRole("heading", { name: "Roll and score" })).toBeTruthy();
    expect(within(card).getByText("Ones")).toBeTruthy();
    expect(within(card).getByText("Add the ones.")).toBeTruthy();
    fireEvent.click(within(card).getByRole("button", { name: "Next" }));
    expect(onClick).toHaveBeenCalledOnce();
  });
});
