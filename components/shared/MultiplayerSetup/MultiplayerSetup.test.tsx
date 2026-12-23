// @vitest-environment jsdom
import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { useState } from "react";
import { afterEach, expect, it, vi } from "vitest";
import { render } from "../../../test-utils/intl";
import MultiplayerSetup from "./MultiplayerSetup";

afterEach(cleanup);

function Example({ initialCode = "", onCreate = vi.fn(), onJoin = vi.fn() }: {
  initialCode?: string;
  onCreate?: () => void;
  onJoin?: () => void;
}) {
  const [name, setName] = useState("");
  const [code, setCode] = useState(initialCode);
  return <MultiplayerSetup name={name} onNameChange={setName} code={code} onCodeChange={setCode} codeLength={32}
    connected busy={false} onCreate={onCreate} onJoin={onJoin} onFindPlayers={async () => true}
    onLeaveOnline={async () => true} canLeaveOnline onlinePlayers={<p>Online player list</p>} />;
}

it("walks through profile, play options, and room-code entry", () => {
  const onCreate = vi.fn();
  const onJoin = vi.fn();
  render(<Example onCreate={onCreate} onJoin={onJoin} />);
  expect(screen.getByRole("link", { name: "Back to game modes" }).querySelector('svg[aria-hidden="true"]')).toBeTruthy();
  expect((screen.getByRole("button", { name: "Continue" }) as HTMLButtonElement).disabled).toBe(true);
  fireEvent.change(screen.getByLabelText("YOUR NICKNAME"), { target: { value: "  Alex  " } });
  fireEvent.click(screen.getByRole("button", { name: "Continue" }));
  expect(screen.getByText("Welcome, Alex")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: /Play with a friend/ }));
  expect(screen.getByRole("button", { name: "Game options" }).querySelector('svg[aria-hidden="true"]')).toBeTruthy();
  expect(screen.getByRole("button", { name: "Create a room" })).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Create a room" }));
  expect(onCreate).toHaveBeenCalledOnce();
  expect((screen.getByRole("button", { name: "Join" }) as HTMLButtonElement).disabled).toBe(true);
  fireEvent.change(screen.getByLabelText("Room code"), { target: { value: "abcdef" } });
  expect((screen.getByRole("button", { name: "Join" }) as HTMLButtonElement).disabled).toBe(false);
  fireEvent.click(screen.getByRole("button", { name: "Join" }));
  expect(onJoin).toHaveBeenCalledOnce();
});

it("takes invite links to the room screen and supports leaving the online lobby", async () => {
  const { unmount } = render(<Example initialCode="abcdef" />);
  fireEvent.change(screen.getByLabelText("YOUR NICKNAME"), { target: { value: "Alex" } });
  fireEvent.click(screen.getByRole("button", { name: "Continue" }));
  expect((screen.getByLabelText("Room code") as HTMLInputElement).value).toBe("abcdef");
  unmount();
  render(<Example />);
  fireEvent.change(screen.getByLabelText("YOUR NICKNAME"), { target: { value: "Alex" } });
  fireEvent.click(screen.getByRole("button", { name: "Continue" }));
  fireEvent.click(screen.getByRole("button", { name: /Find an online player/ }));
  await screen.findByText("Online player list");
  fireEvent.click(screen.getByRole("button", { name: /Game options/ }));
  await waitFor(() => expect(screen.getByText("Welcome, Alex")).toBeTruthy());
});
