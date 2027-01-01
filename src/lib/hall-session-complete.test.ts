import { describe, expect, it } from "vitest";
import {
  hallReadingCompleteCopy,
  isHallReadingComplete,
} from "./hall-session-complete";

describe("館の鑑定終了", () => {
  it("10 往復未満は未完了", () => {
    expect(isHallReadingComplete(0)).toBe(false);
    expect(isHallReadingComplete(9)).toBe(false);
    expect(hallReadingCompleteCopy(9)).toBeNull();
  });

  it("10 往復目で鑑定終了コピーを返す", () => {
    expect(isHallReadingComplete(10)).toBe(true);
    const copy = hallReadingCompleteCopy(10);
    expect(copy?.title).toBe("鑑定終了");
    expect(copy?.summaryCta).toMatch(/まとめ/);
  });
});
