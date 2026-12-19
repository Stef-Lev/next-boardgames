// @vitest-environment jsdom
import { act } from "react";
import { hydrateRoot, type Root } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import useHydratedAudioPreferences, {
  defaultAudioPreferences,
  type AudioPreferences,
} from "./useHydratedAudioPreferences";

function loadMutedPreferences(): AudioPreferences {
  return { ...defaultAudioPreferences, musicVolume: 0, effectsVolume: 0 };
}

function Probe() {
  const { preferences, ready } = useHydratedAudioPreferences(loadMutedPreferences);
  return <span>{preferences.musicVolume}/{preferences.effectsVolume}:{ready ? "ready" : "loading"}</span>;
}

let root: Root | undefined;
let actEnvironmentDescriptor: PropertyDescriptor | undefined;

beforeEach(() => {
  actEnvironmentDescriptor = Object.getOwnPropertyDescriptor(globalThis, "IS_REACT_ACT_ENVIRONMENT");
  Object.defineProperty(globalThis, "IS_REACT_ACT_ENVIRONMENT", {
    configurable: true,
    value: true,
  });
});

afterEach(async () => {
  if (root) {
    await act(async () => root?.unmount());
    root = undefined;
  }
  document.body.innerHTML = "";
  vi.restoreAllMocks();
  if (actEnvironmentDescriptor) {
    Object.defineProperty(globalThis, "IS_REACT_ACT_ENVIRONMENT", actEnvironmentDescriptor);
  } else {
    Reflect.deleteProperty(globalThis, "IS_REACT_ACT_ENVIRONMENT");
  }
});

it("hydrates with defaults before loading saved muted preferences", async () => {
  const container = document.createElement("div");
  container.innerHTML = renderToString(<Probe />);
  document.body.appendChild(container);
  expect(container.textContent).toBe("20/100:loading");

  const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
  await act(async () => {
    root = hydrateRoot(container, <Probe />);
  });

  expect(container.textContent).toBe("0/0:ready");
  expect(consoleError).not.toHaveBeenCalled();
});
