import { describe, expect, it } from "vitest";
import { lifePathNumber } from "./hall-numerology";

describe("hall-numerology", () => {
  it("誕生数を算出する", () => {
    expect(lifePathNumber("1992-05-15")).toBe(5);
    expect(lifePathNumber("2000-01-01")).toBe(4);
  });
});