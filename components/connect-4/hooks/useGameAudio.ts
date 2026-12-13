"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { defaultAudioPreferences, parseAudioPreferences, type AudioPreferences } from "../../../lib/connect-4/audio-preferences";
import type { Game } from "../../../lib/connect-4/connect4";
import { discLandingDelay } from "../../../lib/connect-4/disc-animation";

const storageKey = "connect4-audio-settings";
let current: AudioPreferences | undefined;
const listeners = new Set<() => void>();

function readPreferences(): AudioPreferences {
  try {
    const stored = window.localStorage.getItem(storageKey);
    if (!stored) return defaultAudioPreferences;
    const parsed: unknown = JSON.parse(stored);
    const preferences = parseAudioPreferences(parsed);
    if (preferences) return preferences;
    console.warn("Invalid saved audio settings; using defaults.");
  } catch (error) {
    console.error("Could not read audio settings", error);
  }
  return defaultAudioPreferences;
}

function getSnapshot() {
  if (!current) current = readPreferences();
  return current;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  function onStorage(event: StorageEvent) {
    if (event.key !== storageKey && event.key !== null) return;
    current = readPreferences();
    listeners.forEach((notify) => notify());
  }
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
    if (listeners.size === 0) current = undefined;
  };
}

function updateVolume(kind: "music" | "effects", volume: number) {
  if (!Number.isFinite(volume) || volume < 0 || volume > 100) {
    console.error("Invalid audio volume", volume);
    return;
  }
  const previous = getSnapshot();
  current = kind === "music"
    ? { ...previous, musicVolume: volume, lastMusicVolume: volume > 0 ? volume : previous.lastMusicVolume }
    : { ...previous, effectsVolume: volume, lastEffectsVolume: volume > 0 ? volume : previous.lastEffectsVolume };
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(current));
  } catch (error) {
    console.error("Could not save audio settings", error);
  }
  listeners.forEach((notify) => notify());
}

function play(audio: HTMLAudioElement, onError?: () => void) {
  void audio.play().catch((error: unknown) => {
    console.warn(`Could not play audio: ${audio.src}`, error);
    onError?.();
  });
}

export default function useGameAudio(game: Game) {
  const preferences = useSyncExternalStore(subscribe, getSnapshot, () => defaultAudioPreferences);
  const music = useRef<HTMLAudioElement | null>(null);
  const effects = useRef(new Set<HTMLAudioElement>());
  const interacted = useRef(false);
  const moveCount = game.board.flat().filter(Boolean).length;
  const previousCount = useRef(moveCount);
  const pendingSounds = useRef(new Set<number>());
  const lastRow = game.lastMove?.row;

  useEffect(() => {
    const track = new Audio();
    track.loop = true;
    track.preload = "none";
    track.src = "/audio/connect-4/connect4_night.mp3";
    music.current = track;
    const playingEffects = effects.current;
    const timers = pendingSounds.current;
    function startMusic() {
      interacted.current = true;
      if (track.volume > 0 && track.paused) play(track);
    }
    window.addEventListener("pointerdown", startMusic);
    window.addEventListener("keydown", startMusic);
    return () => {
      window.removeEventListener("pointerdown", startMusic);
      window.removeEventListener("keydown", startMusic);
      track.pause();
      playingEffects.forEach((effect) => effect.pause());
      playingEffects.clear();
      timers.forEach((timer) => window.clearTimeout(timer));
      timers.clear();
      music.current = null;
    };
  }, []);

  useEffect(() => {
    const track = music.current;
    if (!track) return;
    track.volume = preferences.musicVolume / 100;
    if (preferences.musicVolume === 0) track.pause();
    else if (interacted.current && track.paused) play(track);
  }, [preferences.musicVolume]);

  useEffect(() => {
    effects.current.forEach((effect) => {
      effect.volume = preferences.effectsVolume / 100;
      if (preferences.effectsVolume === 0) effect.pause();
    });
    if (preferences.effectsVolume === 0) effects.current.clear();
  }, [preferences.effectsVolume]);

  useEffect(() => {
    const previous = previousCount.current;
    previousCount.current = moveCount;
    if (moveCount < previous) {
      pendingSounds.current.forEach((timer) => window.clearTimeout(timer));
      pendingSounds.current.clear();
    }
    if (moveCount !== previous + 1 || lastRow === undefined) return;
    const timer = window.setTimeout(() => {
      pendingSounds.current.delete(timer);
      const volume = getSnapshot().effectsVolume;
      if (volume === 0) return;
      const sound = new Audio("/audio/connect-4/disc.mp3");
      sound.volume = volume / 100;
      effects.current.add(sound);
      sound.addEventListener("ended", () => effects.current.delete(sound), { once: true });
      sound.addEventListener("error", () => effects.current.delete(sound), { once: true });
      play(sound, () => effects.current.delete(sound));
    }, discLandingDelay(lastRow));
    pendingSounds.current.add(timer);
  }, [moveCount, lastRow]);

  return { preferences, updateVolume };
}
