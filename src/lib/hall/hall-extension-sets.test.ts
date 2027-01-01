import { describe, expect, it } from "vitest";
import {
  canPurchaseExtensionSet,
  hallEffectiveTargetTurns,
  HALL_MAX_EXTENSION_SETS,
} from "./hall-extension-sets";

describe("延長セット", () => {
  it("10 往復 × (1 + 延長)", () => {
    expect(hallEffectiveTargetTurns(0)).toBe(10);
    expect(hallEffectiveTargetTurns(2)).toBe(30);
  });

  it("上限 5 セットまで購入可能", () => {
    expect(canPurchaseExtensionSet(HALL_MAX_EXTENSION_SETS)).toBe(false);
    expect(canPurchaseExtensionSet(HALL_MAX_EXTENSION_SETS - 1)).toBe(true);
  });
});