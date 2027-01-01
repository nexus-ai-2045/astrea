import { describe, expect, it } from "vitest";
import { buildHallSubDivination } from "./hall-sub-divination";

describe("hall-sub-divination", () => {
  it("キャラごとにサブ占術を生成する", () => {
    const base = {
      birthDate: "1990-05-15",
      sessionId: "sess-test",
      entry: {
        birthTime: null,
        tarotCardNumber: null,
        tarotCardName: null,
        tarotIsReversed: null,
        tarotDraws: null,
        lightChoices: {},
        palmFeatures: {},
        subDivination: null,
      },
    };
    expect(buildHallSubDivination({ ...base, specialistId: "sei" }).kind).toBe(
      "tarot",
    );
    expect(buildHallSubDivination({ ...base, specialistId: "tesou" }).kind).toBe(
      "numerology",
    );
  });
});