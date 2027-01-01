import { describe, expect, it } from "vitest";
import {
  DEFAULT_HALL_MOTION_SETTINGS,
  hallMotionClassName,
  shouldPreferReducedMotion,
} from "./hall-motion";

describe("hall-motion", () => {
  it("既定は疑似 Live2D モーション ON", () => {
    expect(DEFAULT_HALL_MOTION_SETTINGS.enabled).toBe(true);
    expect(hallMotionClassName(DEFAULT_HALL_MOTION_SETTINGS)).toContain(
      "hall-motion--on",
    );
  });

  it("OFF と読み上げ中クラスを切り替える", () => {
    expect(hallMotionClassName({ enabled: false })).toContain("hall-motion--off");
    expect(
      hallMotionClassName({ enabled: true }, { isSpeaking: true }),
    ).toContain("hall-motion--speaking");
  });

  it("prefers-reduced-motion を尊重する判定を持つ", () => {
    expect(shouldPreferReducedMotion(true)).toBe(true);
    expect(shouldPreferReducedMotion(false)).toBe(false);
    expect(shouldPreferReducedMotion(null)).toBe(false);
  });
});
