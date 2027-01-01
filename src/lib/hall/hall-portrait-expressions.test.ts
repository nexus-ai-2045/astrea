import { describe, expect, it } from "vitest";
import {
  detectSurpriseTone,
  resolveHallExpressionSlot,
  resolveHallPortraitForExpression,
} from "./hall-portrait-expressions";

describe("hall portrait expressions", () => {
  it("静は serious 差分パス", () => {
    expect(
      resolveHallPortraitForExpression("sei", "serious"),
    ).toContain("astrea-serious");
  });

  it("陽は驚きトーンで surprised", () => {
    expect(
      resolveHallExpressionSlot({
        specialistId: "you",
        phaseId: "first-reading",
        latestAssistantText: "えっ、まさか！共感してしまった。",
      }),
    ).toBe("surprised");
    expect(detectSurpriseTone("まさか！")).toBe(true);
  });
});