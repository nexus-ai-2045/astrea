import { describe, expect, it } from "vitest";
import { HALL_ENTRY_TAROT_OPTIONS } from "./hall-entry";
import {
  drawHallTarotOrientation,
  hallTarotMeaningSummary,
  hallTarotOrientationLabel,
  listHallTarotPickCards,
  resolveHallTarotPick,
} from "./hall-tarot-pick";

describe("館タロットめくり", () => {
  it("入口カードは 3〜5 枚", () => {
    const cards = listHallTarotPickCards();
    expect(cards.length).toBeGreaterThanOrEqual(3);
    expect(cards.length).toBeLessThanOrEqual(5);
    expect(cards).toEqual(HALL_ENTRY_TAROT_OPTIONS);
  });

  it("正逆抽選と結果解決ができる", () => {
    expect(drawHallTarotOrientation(() => 0.1)).toBe(false);
    expect(drawHallTarotOrientation(() => 0.9)).toBe(true);
    const pick = resolveHallTarotPick({
      cardNumber: HALL_ENTRY_TAROT_OPTIONS[0]!.number,
      isReversed: true,
    });
    expect(pick).toEqual({
      cardNumber: HALL_ENTRY_TAROT_OPTIONS[0]!.number,
      cardName: HALL_ENTRY_TAROT_OPTIONS[0]!.name,
      isReversed: true,
    });
    expect(hallTarotOrientationLabel(true)).toBe("逆位置");
    expect(
      hallTarotMeaningSummary(HALL_ENTRY_TAROT_OPTIONS[0]!, true),
    ).toBe(HALL_ENTRY_TAROT_OPTIONS[0]!.reversed);
  });

  it("入口外の番号は拒否する", () => {
    expect(resolveHallTarotPick({ cardNumber: 99, isReversed: false })).toBeNull();
  });
});
