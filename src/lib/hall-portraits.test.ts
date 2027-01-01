import { describe, expect, it } from "vitest";
import {
  getHallPortraitSrc,
  getHallPortraitTone,
  HALL_PORTRAIT_FALLBACK,
  listHallPortraitEntries,
} from "./hall-portraits";
import { HALL_SPECIALIST_IDS } from "./hall-specialists";

describe("館の立ち絵マッピング", () => {
  it("5 キャラそれぞれに立ち絵パスがある", () => {
    const entries = listHallPortraitEntries();
    expect(entries).toHaveLength(5);
    expect(entries.map((e) => e.id)).toEqual([...HALL_SPECIALIST_IDS]);
    expect(getHallPortraitSrc("sei")).toBe("/images/astrea-full.webp");
    expect(getHallPortraitSrc("dou")).toBe("/images/hall/dou.webp");
    expect(getHallPortraitSrc("michi")).toBe("/images/hall/mentor-sage.jpg");
    expect(getHallPortraitSrc("you")).toBe("/images/hall/you.webp");
    expect(getHallPortraitSrc("tesou")).toBe("/images/hall/tesou.svg");
  });

  it("不正な specialistId はフォールバックへ落ちる", () => {
    expect(getHallPortraitSrc("nope")).toBe(HALL_PORTRAIT_FALLBACK);
    expect(getHallPortraitSrc(null)).toBe(HALL_PORTRAIT_FALLBACK);
    expect(getHallPortraitSrc(undefined)).toBe(HALL_PORTRAIT_FALLBACK);
    expect(getHallPortraitTone("<script>")).toBe("sei");
  });
});
