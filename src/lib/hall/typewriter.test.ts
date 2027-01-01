import { describe, expect, test } from "vitest";
import {
  hallTypewriterDelayMs,
  shouldHallTypewriterAnimate,
} from "./typewriter";

describe("hall typewriter", () => {
  test("句読点で間隔が伸びる", () => {
    expect(hallTypewriterDelayMs("。")).toBeGreaterThan(
      hallTypewriterDelayMs("あ"),
    );
  });

  test("演出控えめ or reduced motion ではタイプライターしない", () => {
    expect(
      shouldHallTypewriterAnimate({
        isLatestAssistant: true,
        effectsReduced: true,
        prefersReducedMotion: false,
      }),
    ).toBe(false);
    expect(
      shouldHallTypewriterAnimate({
        isLatestAssistant: true,
        effectsReduced: false,
        prefersReducedMotion: true,
      }),
    ).toBe(false);
    expect(
      shouldHallTypewriterAnimate({
        isLatestAssistant: false,
        effectsReduced: false,
        prefersReducedMotion: false,
      }),
    ).toBe(false);
    expect(
      shouldHallTypewriterAnimate({
        isLatestAssistant: true,
        effectsReduced: false,
        prefersReducedMotion: false,
      }),
    ).toBe(true);
  });
});