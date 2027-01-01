import { describe, expect, test } from "vitest";
import {
  AVAILABLE_TAROT_ART,
  tarotArtSrc,
  tarotDeckFilename,
} from "./tarot-art";

describe("tarotArtSrc", () => {
  test("大アルカナ 22 枚は deck パスへ 1:1 対応", () => {
    expect(AVAILABLE_TAROT_ART).toHaveLength(22);
    for (let n = 0; n <= 21; n += 1) {
      const file = tarotDeckFilename(n);
      expect(file, `card ${n}`).toMatch(/\.webp$/);
      expect(tarotArtSrc(n), `card ${n}`).toBe(
        `/images/tarot/deck/${file}`,
      );
    }
  });

  test("愚者と世界のファイル名が仕様どおり", () => {
    expect(tarotDeckFilename(0)).toBe("00-the-fool.webp");
    expect(tarotDeckFilename(21)).toBe("21-the-world.webp");
  });

  test("範囲外の番号は null", () => {
    for (const bad of [-1, 22, 99, 1.5, NaN]) {
      expect(tarotArtSrc(bad), `${bad}`).toBeNull();
    }
  });

  test("用意済み一覧に重複が無い", () => {
    expect(new Set(AVAILABLE_TAROT_ART).size).toBe(AVAILABLE_TAROT_ART.length);
  });
});