import { strict as assert } from "node:assert";
import { test } from "vitest";
import { defaultAudioPreferences, parseAudioPreferences } from "./audio-preferences";

test("accepts saved volumes including muted settings", () => {
  const saved = { ...defaultAudioPreferences, musicVolume: 0, lastMusicVolume: 37, effectsVolume: 65 };
  assert.deepEqual(parseAudioPreferences(saved), saved);
});

test("rejects malformed or out-of-range settings and unusable mute restoration", () => {
  assert.equal(parseAudioPreferences(null), null);
  assert.equal(parseAudioPreferences({ ...defaultAudioPreferences, effectsVolume: 101 }), null);
  assert.equal(parseAudioPreferences({ ...defaultAudioPreferences, musicVolume: "20" }), null);
  assert.equal(parseAudioPreferences({ ...defaultAudioPreferences, lastMusicVolume: 0 }), null);
});
