// @vitest-environment jsdom
import { useState } from "react";
import { cleanup, fireEvent, screen } from "@testing-library/react";
import { render } from "../../../test-utils/intl";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import Dialog from "./Dialog";

beforeAll(() => {
  Object.defineProperty(HTMLDialogElement.prototype, "showModal", {
    configurable: true,
    value(this: HTMLDialogElement) { this.setAttribute("open", ""); },
  });
  Object.defineProperty(HTMLDialogElement.prototype, "close", {
    configurable: true,
    value(this: HTMLDialogElement) {
      this.removeAttribute("open");
      this.dispatchEvent(new Event("close"));
    },
  });
});

afterEach(cleanup);

describe("shared dialog", () => {
  it("closes on Escape and calls onClose once", () => {
    const onClose = vi.fn();
    function Example() {
      const [open, setOpen] = useState(true);
      return <Dialog open={open} title="Confirm" className="custom-dialog" actions={<button>Continue</button>}
        onClose={() => { onClose(); setOpen(false); }} />;
    }

    render(<Example />);
    const dialog = screen.getByRole("dialog", { name: "Confirm" });
    expect(dialog.classList.contains("custom-dialog")).toBe(true);
    expect(dialog.classList.length).toBeGreaterThan(1);
    expect(dialog.hasAttribute("open")).toBe(true);
    fireEvent.keyDown(dialog, { key: "Escape" });
    expect(dialog.hasAttribute("open")).toBe(false);
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
