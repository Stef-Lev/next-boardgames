"use client";

import { useMemo, useSyncExternalStore, type SetStateAction } from "react";

export type AudioPreferences = {
  musicVolume: number;
  effectsVolume: number;
  lastMusicVolume: number;
  lastEffectsVolume: number;
};

export const defaultAudioPreferences: AudioPreferences = {
  musicVolume: 20,
  effectsVolume: 100,
  lastMusicVolume: 20,
  lastEffectsVolume: 100,
};

type Snapshot = {
  preferences: AudioPreferences;
  ready: boolean;
};

const serverSnapshot: Snapshot = { preferences: defaultAudioPreferences, ready: false };

function createStore(loadPreferences: () => AudioPreferences) {
  let snapshot = serverSnapshot;
  const listeners = new Set<() => void>();

  function getSnapshot() {
    if (!snapshot.ready) {
      snapshot = { preferences: loadPreferences(), ready: true };
    }
    return snapshot;
  }

  function subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  }

  function setPreferences(next: SetStateAction<AudioPreferences>) {
    const currentPreferences = getSnapshot().preferences;
    snapshot = {
      preferences: typeof next === "function" ? next(currentPreferences) : next,
      ready: true,
    };
    listeners.forEach((listener) => listener());
  }

  return { getSnapshot, subscribe, setPreferences };
}

export default function useHydratedAudioPreferences(loadPreferences: () => AudioPreferences) {
  const store = useMemo(() => createStore(loadPreferences), [loadPreferences]);
  const { preferences, ready } = useSyncExternalStore(
    store.subscribe,
    store.getSnapshot,
    () => serverSnapshot,
  );

  return { preferences, setPreferences: store.setPreferences, ready };
}
