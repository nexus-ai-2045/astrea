import { describe, expect, it } from "vitest";
import { HALL_ENTRY_TAROT_OPTIONS } from "./hall-entry";
import {
  defaultHighlightSlotForTurn,
  detectMentionedTarotCardNumbers,
  formatHallTarotDrawsForPrompt,
  parseHallTarotDraws,
} from "./hall-tarot-draw";

describe("卓上スリーカード", () => {
  const draws = [
    {
      slot: "air" as const,
      cardNumber: HALL_ENTRY_TAROT_OPTIONS[0].number,
      isReversed: false,
    },
    {
      slot: "hook" as const,
      cardNumber: HALL_ENTRY_TAROT_OPTIONS[1].number,
      isReversed: true,
    },
    {
      slot: "key" as const,
      cardNumber: HALL_ENTRY_TAROT_OPTIONS[2].number,
      isReversed: false,
    },
  ];

  it("3 枚・枠順・重複なしを検証する", () => {
    const parsed = parseHallTarotDraws(draws);
    expect(parsed).not.toBeNull();
    expect(parsed).toHaveLength(3);
    expect(parseHallTarotDraws(draws.slice(0, 2))).toBeNull();
    expect(
      parseHallTarotDraws([
        draws[0],
        { ...draws[1], cardNumber: draws[0].cardNumber },
        draws[2],
      ]),
    ).toBeNull();
  });

  it("プロンプト用文字列とハイライト推定", () => {
    const parsed = parseHallTarotDraws(draws)!;
    const text = formatHallTarotDrawsForPrompt(parsed);
    expect(text).toContain("今の空気");
    expect(text).toContain("引っかかり");
    expect(text).toContain("抜ける鍵");
    expect(detectMentionedTarotCardNumbers(parsed[1]!.cardName, parsed)).toEqual([
      parsed[1]!.cardNumber,
    ]);
    expect(defaultHighlightSlotForTurn(2)).toBe("air");
    expect(defaultHighlightSlotForTurn(3)).toBe("hook");
    expect(defaultHighlightSlotForTurn(4)).toBe("key");
    expect(defaultHighlightSlotForTurn(5)).toBe("key");
  });
});
