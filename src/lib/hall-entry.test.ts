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
    expect(parsed.value.extras.birthTimeUnknown).toBe(false);
    expect(parsed.value.bloodType).toBe("unknown");
  });

  it("出生時刻未入力は birthTimeUnknown=true（正午仮置きなし）", () => {
    const parsed = parseHallEntryPayload({
      activeSpecialist: "sei",
      birthDate: "1992-08-14",
      topic: "人間関係",
    });
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    expect(parsed.value.extras.birthTime).toBeNull();
    expect(parsed.value.extras.birthTimeUnknown).toBe(true);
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
      birthDate: "1988-03-02",
      topic: "目標",
      lightChoices: { pace: "a", order: "b", feel: "c" },
    });
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.value.birthDate).toBe("1988-03-02");
    }
  });

  it("陽は卓上スリーカード（air/hook/key）が必須", () => {
    expect(HALL_ENTRY_TAROT_OPTIONS.length).toBeGreaterThanOrEqual(3);
    expect(HALL_ENTRY_TAROT_OPTIONS.length).toBeLessThanOrEqual(5);

    const oneCard = parseHallEntryPayload({
      activeSpecialist: "you",
      topic: "気分",
      tarotCardNumber: HALL_ENTRY_TAROT_OPTIONS[0].number,
      tarotIsReversed: true,
    });
    expect(oneCard.ok).toBe(false);

    const ok = parseHallEntryPayload({
      activeSpecialist: "you",
      topic: "気分",
      tarotDraws: [
        {
          slot: "air",
          cardNumber: HALL_ENTRY_TAROT_OPTIONS[0].number,
          isReversed: false,
        },
        {
          slot: "hook",
          cardNumber: HALL_ENTRY_TAROT_OPTIONS[1].number,
          isReversed: true,
        },
        {
          slot: "key",
          cardNumber: HALL_ENTRY_TAROT_OPTIONS[2].number,
          isReversed: false,
        },
      ],
    });
    expect(ok.ok).toBe(true);
    if (!ok.ok) return;
    expect(ok.value.extras.tarotDraws).toHaveLength(3);
    expect(ok.value.extras.tarotCardName).toBeTruthy();
    expect(ok.value.extras.tarotIsReversed).toBe(false);
  });

  it("陽は生年月日を受け付けない", () => {
    const rej = parseHallEntryPayload({
      activeSpecialist: "you",
      birthDate: "2000-01-01",
      topic: "気分",
      tarotDraws: [
        { slot: "air", cardNumber: 0, isReversed: false },
        { slot: "hook", cardNumber: 1, isReversed: false },
        { slot: "key", cardNumber: 6, isReversed: false },
      ],
    });
    expect(rej.ok).toBe(false);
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

  it("手は palmImageProvided のみでも入口を通す", () => {
    const ok = parseHallEntryPayload({
      activeSpecialist: "tesou",
      topic: "生き方",
      palmImageProvided: true,
    });
    expect(ok.ok).toBe(true);
  });
});
