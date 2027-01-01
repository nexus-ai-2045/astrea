import { describe, expect, test } from "vitest";
import {
  HALL_BGM_CORRIDOR,
  HALL_SFX,
  hallBgmTrackForSpecialist,
  hallEffectiveBgmVolume,
} from "./hall-audio-constants";

describe("hall audio constants", () => {
  test("廊下と 5 系統の BGM パス", () => {
    expect(HALL_BGM_CORRIDOR).toBe("/audio/bgm/00-hall-corridor.mp3");
    expect(hallBgmTrackForSpecialist("sei")).toBe(
      "/audio/bgm/01-astrea-starlight.mp3",
    );
    expect(hallBgmTrackForSpecialist("dou")).toBe(
      "/audio/bgm/02-shinjuku-mother.mp3",
    );
    expect(hallBgmTrackForSpecialist("you")).toBe(
      "/audio/bgm/04-midnight-tarot-palm.mp3",
    );
    expect(hallBgmTrackForSpecialist("tesou")).toBe(
      "/audio/bgm/04-midnight-tarot-palm.mp3",
    );
  });

  test("SFX は public/audio/sfx 配下", () => {
    expect(HALL_SFX.cardFlip).toBe("/audio/sfx/sfx-card-flip.mp3");
    expect(HALL_SFX.nightAmbience).toBe(
      "/audio/sfx/sfx-night-ambience.mp3",
    );
  });

  test("ミュートとダッキングで音量が変わる", () => {
    expect(hallEffectiveBgmVolume({ muted: true, ducking: false })).toBe(0);
    const normal = hallEffectiveBgmVolume({ muted: false, ducking: false });
    const ducked = hallEffectiveBgmVolume({ muted: false, ducking: true });
    expect(ducked).toBeLessThan(normal);
  });
});