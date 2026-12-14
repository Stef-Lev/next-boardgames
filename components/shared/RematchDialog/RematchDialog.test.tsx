// @vitest-environment jsdom
import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { render } from "../../../test-utils/intl";
import RematchDialog from "./RematchDialog";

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

const initialProps = {
  finished: true,
  ownSuggested: false,
  otherSuggested: false,
  otherPlayerName: "Alex",
  disabled: false,
  onSuggest: vi.fn(),
};

describe("shared rematch dialog", () => {
  it("confirms a suggestion and shows the waiting state", () => {
    const onSuggest = vi.fn();
    const { rerender } = render(<RematchDialog {...initialProps} onSuggest={onSuggest} />);
    fireEvent.click(screen.getByRole("button", { name: "Suggest rematch" }));
    const dialog = screen.getByRole("dialog", { name: "Suggest a rematch?" });
    expect(within(dialog).getByText(/Send Alex a rematch suggestion/)).toBeTruthy();
    fireEvent.click(within(dialog).getByRole("button", { name: "Suggest rematch" }));
    expect(onSuggest).toHaveBeenCalledTimes(1);
    rerender(<RematchDialog {...initialProps} onSuggest={onSuggest} ownSuggested />);
    expect(screen.getByText("Rematch suggested. Waiting for Alex…")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Suggestion sent" }).hasAttribute("disabled")).toBe(true);
  });

  it("allows dismissing and accepting an incoming suggestion and resets for later matches", () => {
    const onSuggest = vi.fn();
    const props = { ...initialProps, onSuggest, otherSuggested: true };
    const { rerender } = render(<RematchDialog {...props} />);
    let dialog = screen.getByRole("dialog", { name: "Accept the rematch?" });
    expect(within(dialog).getByText(/Alex is ready for another game/)).toBeTruthy();
    fireEvent.click(within(dialog).getByRole("button", { name: "Not now" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Accept rematch" }));
    dialog = screen.getByRole("dialog", { name: "Accept the rematch?" });
    fireEvent.click(within(dialog).getByRole("button", { name: "Accept rematch" }));
    expect(onSuggest).toHaveBeenCalledTimes(1);
    rerender(<RematchDialog {...props} finished={false} />);
    rerender(<RematchDialog {...props} />);
    expect(screen.getByRole("dialog", { name: "Accept the rematch?" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Not now" }));
    rerender(<RematchDialog {...props} otherSuggested={false} />);
    rerender(<RematchDialog {...props} />);
    expect(screen.getByRole("dialog", { name: "Accept the rematch?" })).toBeTruthy();
  });

  it("prevents suggestions while unfinished or disabled, including an open dialog", () => {
    const onSuggest = vi.fn();
    const { rerender } = render(<RematchDialog {...initialProps} onSuggest={onSuggest} finished={false} />);
    expect(screen.getByRole("button", { name: "Suggest rematch" }).hasAttribute("disabled")).toBe(true);
    rerender(<RematchDialog {...initialProps} onSuggest={onSuggest} />);
    fireEvent.click(screen.getByRole("button", { name: "Suggest rematch" }));
    rerender(<RematchDialog {...initialProps} onSuggest={onSuggest} disabled />);
    const confirm = within(screen.getByRole("dialog")).getByRole("button", { name: "Suggest rematch" });
    expect(confirm.hasAttribute("disabled")).toBe(true);
    fireEvent.click(confirm);
    expect(onSuggest).not.toHaveBeenCalled();
  });
});
