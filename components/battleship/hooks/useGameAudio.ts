"use client";

import { useCallback, useEffect, useRef } from "react";
import useHydratedAudioPreferences, {
  defaultAudioPreferences,
  type AudioPreferences,
} from "../../shared/AudioSettings/useHydratedAudioPreferences";

const storageKey = "battleship-audio-settings";

function validVolume(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= 100;
}

function loadPreferences(): AudioPreferences {
  try {
    const stored = window.localStorage.getItem(storageKey);
    if (!stored) return defaultAudioPreferences;
    const value: unknown = JSON.parse(stored);
    if (typeof value === "object" && value !== null &&
      "musicVolume" in value && validVolume(value.musicVolume) &&
      "effectsVolume" in value && validVolume(value.effectsVolume) &&
      "lastMusicVolume" in value && validVolume(value.lastMusicVolume) && value.lastMusicVolume > 0 &&
      "lastEffectsVolume" in value && validVolume(value.lastEffectsVolume) && value.lastEffectsVolume > 0) {
      return {
        musicVolume: value.musicVolume, effectsVolume: value.effectsVolume,
        lastMusicVolume: value.lastMusicVolume, lastEffectsVolume: value.lastEffectsVolume,
      };
    }
    console.error("Invalid saved Battleship audio settings.");
  } catch (error) {
    console.error("Could not load saved audio settings", error);
  }
  return defaultAudioPreferences;
}

function play(audio: HTMLAudioElement) {
  void audio.play().catch((error: unknown) => {
    if (error instanceof DOMException && error.name === "AbortError") return;
    console.error("Could not play audio", error);
  });
}

export default function useGameAudio() {
  const { preferences, setPreferences, ready } = useHydratedAudioPreferences(loadPreferences);
  const current = useRef(defaultAudioPreferences);
  const music = useRef<HTMLAudioElement>(null);
  const hit = useRef<HTMLAudioElement>(null);
  const bomb = useRef<HTMLAudioElement>(null);

  useEffect(() => {
    current.current = preferences;
  }, [preferences]);

  useEffect(() => {
    if (!ready) return;
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(preferences));
    } catch (error) {
      console.error("Could not save audio settings", error);
    }
  }, [preferences, ready]);

  useEffect(() => {
    const tracks = [music.current, hit.current, bomb.current];
    return () => { tracks.forEach((track) => track?.pause()); };
  }, []);

  const startMusic = useCallback(() => {
    const track = music.current;
    const volume = current.current.musicVolume;
    if (!ready || !track || !volume || !track.paused) return;
    track.volume = volume / 100;
    play(track);
  }, [ready]);

  const playEffect = useCallback((effect: "hit" | "bomb" | null) => {
    if (!ready || !effect || current.current.effectsVolume === 0) return;
    const track = effect === "hit" ? hit.current : bomb.current;
    if (!track) return;
    track.volume = current.current.effectsVolume / 100;
    track.currentTime = 0;
    play(track);
  }, [ready]);

  function updateMusicVolume(volume: number) {
    const next = { ...current.current, musicVolume: volume, lastMusicVolume: volume > 0 ? volume : current.current.lastMusicVolume };
    current.current = next;
    setPreferences(next);
    if (music.current) {
      music.current.volume = volume / 100;
      if (volume === 0) music.current.pause();
      else startMusic();
    }
  }

  function updateEffectsVolume(volume: number) {
    const next = { ...current.current, effectsVolume: volume, lastEffectsVolume: volume > 0 ? volume : current.current.lastEffectsVolume };
    current.current = next;
    setPreferences(next);
    for (const track of [hit.current, bomb.current]) {
      if (!track) continue;
      track.volume = volume / 100;
      if (volume === 0) track.pause();
    }
  }

  return {
    music, hit, bomb, preferences, startMusic, playEffect,
    updateMusicVolume, updateEffectsVolume,
    toggleMusicMute: () => updateMusicVolume(current.current.musicVolume === 0 ? current.current.lastMusicVolume : 0),
    toggleEffectsMute: () => updateEffectsVolume(current.current.effectsVolume === 0 ? current.current.lastEffectsVolume : 0),
  };
}
