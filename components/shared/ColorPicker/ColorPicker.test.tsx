// @vitest-environment jsdom
import { cleanup, fireEvent, screen } from "@testing-library/react";
import { render } from "../../../test-utils/intl";
import { afterEach, expect, it, vi } from "vitest";
import ColorPicker from "./ColorPicker";

afterEach(cleanup);
it("renders supplied choices and reports the selected value", () => {
  const onChange = vi.fn();
  render(<ColorPicker label="Choose a color" value={1} onChange={onChange} className="custom-picker" options={[
    { value: 1, name: "Black", hint: "First", icon: <span /> },
    { value: 2, name: "White", hint: "Second", icon: <span /> },
  ]} />);
  expect(screen.getByRole("group", { name: "Choose a color" }).classList.contains("custom-picker")).toBe(true);
  expect(screen.getByRole("button", { name: "Black. First" }).getAttribute("aria-pressed")).toBe("true");
  fireEvent.click(screen.getByRole("button", { name: "White. Second" }));
  expect(onChange).toHaveBeenCalledWith(2);
});
