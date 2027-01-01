import { describe, expect, it } from "vitest";
import {
  DEFAULT_HALL_BG_SOURCE,
  DEFAULT_HALL_ROSTER_MODE,
  HALL_BG_SOURCE_OPTIONS,
  HALL_BG_V3_BOOTH,
  HALL_BG_V3_CURTAIN,
  HALL_ROSTER_MODE_OPTIONS,
  hallBgImageForScene,
  hallShellBgClassName,
  isSpecialistVisibleInRoster,
  listHallSpecialistsForRoster,
} from "./hall-prototype";

describe("館プロトタイプ比較スイッチ", () => {
  it("既定は v3 背景と 5 人構成", () => {
    expect(DEFAULT_HALL_BG_SOURCE).toBe("v3");
    expect(DEFAULT_HALL_ROSTER_MODE).toBe("five");
    expect(HALL_BG_SOURCE_OPTIONS.map((o) => o.id)).toEqual(["v3", "legacy"]);
    expect(HALL_ROSTER_MODE_OPTIONS.map((o) => o.id)).toEqual(["five", "four"]);
  });

  it("背景比較で v3 / 従来を切り替える", () => {
    expect(hallBgImageForScene("v3", "entry")).toBe(HALL_BG_V3_CURTAIN);
    expect(hallBgImageForScene("v3", "booth")).toBe(HALL_BG_V3_BOOTH);
    expect(hallBgImageForScene("legacy", "entry")).toBeNull();
    expect(hallShellBgClassName("v3", "entry")).toBe("hall-shell--bg-v3-entry");
    expect(hallShellBgClassName("v3", "booth")).toBe("hall-shell--bg-v3-booth");
    expect(hallShellBgClassName("legacy", "entry", "cool")).toBe(
      "hall-shell--bg-cool",
    );
  });

  it("人数構成比較で 5 人 / 4 人を切り替える", () => {
    expect(listHallSpecialistsForRoster("five").map((s) => s.id)).toEqual([
      "sei",
      "dou",
      "michi",
      "you",
      "tesou",
    ]);
    expect(listHallSpecialistsForRoster("four").map((s) => s.id)).toEqual([
      "sei",
      "dou",
      "michi",
      "you",
    ]);
    expect(isSpecialistVisibleInRoster("tesou", "five")).toBe(true);
    expect(isSpecialistVisibleInRoster("tesou", "four")).toBe(false);
  });
});
