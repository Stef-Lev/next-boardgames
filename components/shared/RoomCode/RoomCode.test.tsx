// @vitest-environment jsdom
import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { render } from "../../../test-utils/intl";
import RoomCode from "./RoomCode";

const originalClipboard = Object.getOwnPropertyDescriptor(navigator, "clipboard");

afterEach(() => {
  cleanup();
  if (originalClipboard) Object.defineProperty(navigator, "clipboard", originalClipboard);
  else Reflect.deleteProperty(navigator, "clipboard");
});

it("copies the exact room code and shows confirmation", async () => {
  const writeText = vi.fn().mockResolvedValue(undefined);
  Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } });
  const code = "9ffba1f62915aed66cc90f7155fd4bb5";
  const { rerender } = render(<RoomCode code={code} />);
  fireEvent.click(screen.getByRole("button", { name: `Copy room code ${code}` }));
  await waitFor(() => expect(writeText).toHaveBeenCalledWith(code));
  expect(await screen.findByText("Copied!")).toBeTruthy();
  rerender(<RoomCode code="ABC123" />);
  expect(screen.getByText("Share this with your opponent.")).toBeTruthy();
});

it("reports clipboard failures without claiming the code was copied", async () => {
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value: { writeText: vi.fn().mockRejectedValue(new Error("Clipboard unavailable")) },
  });
  render(<RoomCode code="ABC123" />);
  fireEvent.click(screen.getByRole("button", { name: "Copy room code ABC123" }));
  expect((await screen.findByRole("alert")).textContent).toContain("Could not copy the code.");
  expect(screen.queryByText("Copied!")).toBeNull();
});
