import { describe, expect, it } from "vitest";
import {
  hallTargetTurns,
  resolveHallConsultationPhase,
  defaultExpressionSlotForPhase,
} from "./sessionPhases";

describe("sessionPhases", () => {
  it("標準は 10 往復", () => {
    expect(hallTargetTurns()).toBe(10);
  });

  it("章ラベルが自然な日本語", () => {
    expect(resolveHallConsultationPhase({ turnCount: 0, targetTurns: 10, readingComplete: false }).label).toBe(
      "相談テーマ",
    );
    expect(
      resolveHallConsultationPhase({ turnCount: 2, targetTurns: 10, readingComplete: false })
        .label,
    ).toBe("第一の鑑定");
    expect(
      resolveHallConsultationPhase({ turnCount: 7, targetTurns: 10, readingComplete: false })
        .label,
    ).toBe("深掘り・第二の鑑定");
    expect(
      resolveHallConsultationPhase({ turnCount: 10, targetTurns: 10, readingComplete: true })
        .label,
    ).toBe("鑑定のまとめ");
  });

  it("フェーズから表情スロット", () => {
    expect(defaultExpressionSlotForPhase("second-reading")).toBe("serious");
    expect(defaultExpressionSlotForPhase("summary")).toBe("warm");
  });
});