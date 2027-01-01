import { describe, expect, it } from "vitest";
import {
  getHallPortraitSrc,
  getHallPortraitSrcCandidates,
  getHallPortraitTone,
  HALL_PORTRAIT_FALLBACK,
  HALL_TESOU_PORTRAIT_FALLBACK,
  HALL_TESOU_PORTRAIT_PRIMARY,
  listHallPortraitEntries,
} from "./hall-portraits";
import { HALL_SPECIALIST_IDS } from "./hall-specialists";

describe("館の立ち絵マッピング", () => {
  it("5 キャラそれぞれに立ち絵パスがある", () => {
    const entries = listHallPortraitEntries();
    expect(entries).toHaveLength(5);
    expect(entries.map((e) => e.id)).toEqual([...HALL_SPECIALIST_IDS]);
    expect(getHallPortraitSrc("sei")).toBe("/images/portraits/astrea-v4.jpg");
    expect(getHallPortraitSrc("dou")).toBe(
      "/images/portraits/shinjuku-haha.jpg",
    );
    expect(getHallPortraitSrc("michi")).toBe("/images/hall/mentor-sage.jpg");
    expect(getHallPortraitSrc("you")).toBe("/images/hall/you.webp");
    expect(getHallPortraitSrc("tesou")).toBe(HALL_TESOU_PORTRAIT_PRIMARY);
  });

  it("手相見は palm-reader 受け口 → SVG フォールバック", () => {
    expect(getHallPortraitSrcCandidates("tesou")).toEqual([
      HALL_TESOU_PORTRAIT_PRIMARY,
      HALL_TESOU_PORTRAIT_FALLBACK,
      HALL_PORTRAIT_FALLBACK,
    ]);
    expect(HALL_TESOU_PORTRAIT_PRIMARY).toBe(
      "/images/portraits/palm-reader.jpg",
    );
  });

  it("不正な specialistId はフォールバックへ落ちる", () => {
    expect(getHallPortraitSrc("nope")).toBe(HALL_PORTRAIT_FALLBACK);
    expect(getHallPortraitSrc(null)).toBe(HALL_PORTRAIT_FALLBACK);
    expect(getHallPortraitSrc(undefined)).toBe(HALL_PORTRAIT_FALLBACK);
    expect(getHallPortraitTone("<script>")).toBe("sei");
  });
});
