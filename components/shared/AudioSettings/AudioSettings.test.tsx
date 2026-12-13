// @vitest-environment jsdom
import { cleanup, fireEvent, screen } from "@testing-library/react";
import { render } from "../../../test-utils/intl";
import { afterEach, beforeAll, expect, it, vi } from "vitest";
import AudioSettings from "./AudioSettings";

beforeAll(() => {
  Object.defineProperty(HTMLDialogElement.prototype, "showModal", {
    configurable: true,
    value(this: HTMLDialogElement) { this.setAttribute("open", ""); },
  });
  Object.defineProperty(HTMLDialogElement.prototype, "close", {
    configurable: true,
    value(this: HTMLDialogElement) { this.removeAttribute("open"); this.dispatchEvent(new Event("close")); },
  });
});
afterEach(cleanup);

it("opens the branded settings, routes volume controls, and restores focus on Escape", () => {
  const music = vi.fn();
  const effects = vi.fn();
  const toggleMusic = vi.fn();
  const toggleEffects = vi.fn();
  const onOpen = vi.fn();
  render(<AudioSettings gameName="Othello" gameCaption="THE STRATEGY CLASSIC" logoSrc="/images/othello/logo.svg"
    musicVolume={20} effectsVolume={0} onMusicVolumeChange={music} onEffectsVolumeChange={effects}
    onToggleMusicMute={toggleMusic} onToggleEffectsMute={toggleEffects} onOpen={onOpen}
    className="custom-trigger" dialogClassName="custom-dialog" />);

  const trigger = screen.getByRole("button", { name: "Audio settings" });
  expect(trigger.classList.contains("custom-trigger")).toBe(true);
  expect(trigger.classList.length).toBeGreaterThan(1);
  fireEvent.click(trigger);
  expect(onOpen).toHaveBeenCalledOnce();
  const dialog = screen.getByRole("dialog", { name: "Audio settings" });
  expect(dialog.classList.contains("custom-dialog")).toBe(true);
  expect(dialog.classList.length).toBeGreaterThan(1);
  expect(document.activeElement).toBe(screen.getByRole("button", { name: "Close settings" }));
  expect(screen.getByRole("link", { name: "Othello home" })).toBeTruthy();
  fireEvent.change(screen.getByLabelText("Music"), { target: { value: "35" } });
  fireEvent.change(screen.getByLabelText("Sound effects"), { target: { value: "60" } });
  fireEvent.click(screen.getByRole("button", { name: "Mute music" }));
  fireEvent.click(screen.getByRole("button", { name: "Unmute sound effects" }));
  expect(music).toHaveBeenCalledWith(35);
  expect(effects).toHaveBeenCalledWith(60);
  expect(toggleMusic).toHaveBeenCalledOnce();
  expect(toggleEffects).toHaveBeenCalledOnce();
  fireEvent.keyDown(dialog, { key: "Escape" });
  expect(dialog.hasAttribute("open")).toBe(false);
  expect(document.activeElement).toBe(trigger);
});
