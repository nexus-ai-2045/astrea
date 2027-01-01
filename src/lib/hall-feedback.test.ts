import { describe, expect, it } from "vitest";
import { findHallUiJargon } from "./hall-ui-copy";
import {
  formatHallFeedbackMemo,
  listHallFeedbackPublicCopy,
} from "./hall-feedback";

describe("館フィードバックメモ", () => {
  it("キャラ・往復・画面URL・気づきを整形する", () => {
    const text = formatHallFeedbackMemo({
      specialistLabel: "陽｜明るい友達",
      turnCount: 4,
      pageUrl: "http://localhost:3000/hall?debug=1",
      note: "タロットの説明がちょうどよい",
    });

    expect(text).toContain("【館の気づきメモ】");
    expect(text).toContain("キャラ: 陽｜明るい友達");
    expect(text).toContain("往復: 4");
    expect(text).toContain("画面: http://localhost:3000/hall?debug=1");
    expect(text).toContain("タロットの説明がちょうどよい");
  });

  it("空メモでもコピー可能なフォールバックを入れる", () => {
    const text = formatHallFeedbackMemo({
      specialistLabel: "  ",
      turnCount: -2.7,
      pageUrl: "  ",
      note: "   ",
    });
    expect(text).toContain("キャラ: 未選択");
    expect(text).toContain("往復: 0");
    expect(text).toContain("画面: /hall");
    expect(text).toContain("（メモなし）");
  });

  it("公開コピーに専門用語を含めない", () => {
    expect(findHallUiJargon(listHallFeedbackPublicCopy())).toEqual([]);
  });
});
