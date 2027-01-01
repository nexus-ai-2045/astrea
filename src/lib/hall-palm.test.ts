import { describe, expect, it } from "vitest";
import {
  HALL_PALM_FEATURE_QUESTIONS,
  describePalmFeaturesJa,
  formatPalmFeaturesForPrompt,
  parsePalmFeatures,
} from "./hall-palm";

describe("手相 3 タップ入力", () => {
  it("3 問それぞれに 3 選択肢がある", () => {
    expect(HALL_PALM_FEATURE_QUESTIONS).toHaveLength(3);
    expect(HALL_PALM_FEATURE_QUESTIONS.map((q) => q.id)).toEqual([
      "life",
      "head",
      "heart",
    ]);
    for (const q of HALL_PALM_FEATURE_QUESTIONS) {
      expect(q.choices).toHaveLength(3);
    }
  });

  it("完全な選択だけを受理する", () => {
    expect(parsePalmFeatures({ life: "clear", head: "curve" })).toBeNull();
    expect(
      parsePalmFeatures({ life: "clear", head: "nope", heart: "up" }),
    ).toBeNull();
    expect(
      parsePalmFeatures({ life: "clear", head: "curve", heart: "fine" }),
    ).toEqual({
      life: "clear",
      head: "curve",
      heart: "fine",
    });
  });

  it("プロンプト用に日常語へ展開する", () => {
    const features = { life: "soft", head: "long", heart: "up" };
    const text = formatPalmFeaturesForPrompt(features);
    expect(text).toContain("やわらかめ");
    expect(text).toContain("長め");
    expect(text).toContain("上向き");
    expect(describePalmFeaturesJa(features).head).toBe("長め");
  });
});
