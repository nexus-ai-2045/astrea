import { describe, expect, it } from "vitest";
import {
  HALL_ENTRY_TAROT_OPTIONS,
  HALL_LIGHT_TEMPERAMENT_QUESTIONS,
  parseHallEntryPayload,
  scoreLightTemperament,
} from "./hall-entry";
import { HALL_PALM_FEATURE_QUESTIONS } from "./hall-palm";

describe("館の入口入力", () => {
  it("静は生年月日と任意の出生時刻を受け取る", () => {
    const parsed = parseHallEntryPayload({
      activeSpecialist: "sei",
      birthDate: "1992-08-14",
      birthTime: "21:30",
      topic: "人間関係",
    });
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    expect(parsed.value.extras.birthTime).toBe("21:30");
    expect(parsed.value.bloodType).toBe("unknown");
  });

  it("動は血液型必須", () => {
    const missing = parseHallEntryPayload({
      activeSpecialist: "dou",
      birthDate: "1992-08-14",
      topic: "人間関係",
    });
    expect(missing.ok).toBe(false);

    const ok = parseHallEntryPayload({
      activeSpecialist: "dou",
      birthDate: "1992-08-14",
      bloodType: "A",
      topic: "人間関係",
    });
    expect(ok.ok).toBe(true);
  });

  it("導は軽い気質チェックからスコアを作る", () => {
    expect(HALL_LIGHT_TEMPERAMENT_QUESTIONS).toHaveLength(3);
    const answers = scoreLightTemperament({
      pace: "a",
      order: "b",
      feel: "c",
    });
    expect(answers).not.toBeNull();

    const parsed = parseHallEntryPayload({
      activeSpecialist: "michi",
      topic: "目標",
      lightChoices: { pace: "a", order: "b", feel: "c" },
    });
    expect(parsed.ok).toBe(true);
  });

  it("陽は入口カード3〜5枚から1枚とめくり正逆を選ぶ", () => {
    expect(HALL_ENTRY_TAROT_OPTIONS.length).toBeGreaterThanOrEqual(3);
    expect(HALL_ENTRY_TAROT_OPTIONS.length).toBeLessThanOrEqual(5);
    const bad = parseHallEntryPayload({
      activeSpecialist: "you",
      topic: "気分",
      tarotCardNumber: 99,
      tarotIsReversed: false,
    });
    expect(bad.ok).toBe(false);

    const missingOrientation = parseHallEntryPayload({
      activeSpecialist: "you",
      topic: "気分",
      tarotCardNumber: HALL_ENTRY_TAROT_OPTIONS[0].number,
    });
    expect(missingOrientation.ok).toBe(false);

    const ok = parseHallEntryPayload({
      activeSpecialist: "you",
      topic: "気分",
      tarotCardNumber: HALL_ENTRY_TAROT_OPTIONS[0].number,
      tarotIsReversed: true,
    });
    expect(ok.ok).toBe(true);
    if (!ok.ok) return;
    expect(ok.value.extras.tarotCardName).toBeTruthy();
    expect(ok.value.extras.tarotIsReversed).toBe(true);
  });

  it("手は 3 タップの手相特徴が必須", () => {
    expect(HALL_PALM_FEATURE_QUESTIONS).toHaveLength(3);
    const missing = parseHallEntryPayload({
      activeSpecialist: "tesou",
      topic: "生き方",
      palmFeatures: { life: "clear" },
    });
    expect(missing.ok).toBe(false);

    const ok = parseHallEntryPayload({
      activeSpecialist: "tesou",
      topic: "生き方",
      palmFeatures: { life: "branch", head: "straight", heart: "flat" },
    });
    expect(ok.ok).toBe(true);
    if (!ok.ok) return;
    expect(ok.value.extras.palmFeatures).toEqual({
      life: "branch",
      head: "straight",
      heart: "flat",
    });
  });
});
