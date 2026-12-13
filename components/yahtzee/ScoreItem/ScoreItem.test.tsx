// @vitest-environment jsdom
import { cleanup, screen } from "@testing-library/react";
import { render } from "../../../test-utils/intl";
import { afterEach, expect, it, vi } from "vitest";
import ScoreItem from "./ScoreItem";
import ScoreSymbol from "../ScoreSymbol/ScoreSymbol";

afterEach(cleanup);

it("preserves the custom class for both selectable and scored rows", () => {
  const { rerender } = render(<ScoreItem title="Ones" value={null} preview={3} onSelect={vi.fn()} className="custom-score" />);
  const button = screen.getByRole("button");
  expect(button.classList.contains("custom-score")).toBe(true);
  expect(button.classList.length).toBeGreaterThan(1);
  rerender(<ScoreItem title="Ones" value={3} className="custom-score" />);
  expect(screen.getByText("Ones").parentElement?.classList.contains("custom-score")).toBe(true);
});

it("applies the custom class to both score-symbol SVG variants", () => {
  const { container, rerender } = render(<ScoreSymbol category="one" className="custom-symbol" />);
  expect(container.querySelector("svg")?.classList.contains("custom-symbol")).toBe(true);
  rerender(<ScoreSymbol summary="bonus" className="custom-symbol" />);
  expect(container.querySelector("svg")?.classList.contains("custom-symbol")).toBe(true);
});
