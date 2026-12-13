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

export function parseAudioPreferences(value: unknown): AudioPreferences | null {
  if (typeof value !== "object" || value === null) return null;
  function validVolume(volume: unknown): volume is number {
    return typeof volume === "number" && Number.isFinite(volume) && volume >= 0 && volume <= 100;
  }
  if (!("musicVolume" in value) || !validVolume(value.musicVolume) ||
      !("effectsVolume" in value) || !validVolume(value.effectsVolume) ||
      !("lastMusicVolume" in value) || !validVolume(value.lastMusicVolume) || value.lastMusicVolume === 0 ||
      !("lastEffectsVolume" in value) || !validVolume(value.lastEffectsVolume) || value.lastEffectsVolume === 0) return null;
  return {
    musicVolume: value.musicVolume,
    effectsVolume: value.effectsVolume,
    lastMusicVolume: value.lastMusicVolume,
    lastEffectsVolume: value.lastEffectsVolume,
  };
}
