import { describe, expect, it } from "vitest";
import {
  buildHallShareCard,
  extractCoreLine,
} from "./hall-share-card";

describe("サマリーシェアカード", () => {
  it("核心の一言を見出しから抜き出す", () => {
    const advice = [
      "寄り添い: よく話してくれました。",
      "核心の一言: 急ぎすぎているのではなく、確かめたいだけです。",
      "次の一手: 今夜は短いメモを一枚だけ書く。",
    ].join("\n");
    expect(extractCoreLine(advice)).toContain("急ぎすぎているのではなく");
  });

  it("見出しが無くても先頭の意味ある行へ落ちる", () => {
    expect(extractCoreLine("静かに一歩戻ると見えます。")).toBe(
      "静かに一歩戻ると見えます。",
    );
  });

  it("空でもフォールバック文言を返す", () => {
    expect(extractCoreLine(null)).toMatch(/第一歩/);
    expect(extractCoreLine("")).toMatch(/第一歩/);
  });

  it("定型の AI 開示文は核心として使わない", () => {
    const advice = [
      "わたしは AI の占い師です。いまは「人間関係」について、ここまでの言葉を静かに受け止めています。",
      "多くの人が感じることですが、迷っているときは、正しさより安心できる小さな一歩が先になることがあります。",
      "今夜できそうなことは、気持ちを一文だけ書き残すのと、信頼できる人に一言送るのと、どちらが楽そうですか？",
    ].join("\n");
    expect(extractCoreLine(advice)).toContain(
      "正しさより安心できる小さな一歩が先になる",
    );
  });

  it("シェアテキストと4キャラ比較を組み立てる", () => {
    const card = buildHallShareCard({
      topic: "人間関係",
      specialistId: "you",
      integratedAdvice:
        "寄り添い: 大丈夫。\n核心の一言: 明るさは逃げではなく選択です。\n次の一手: 短い連絡を一つ。",
      summaries: {
        sei: "星の象徴として、距離の取り方が鍵。",
        dou: "日柱の気質は、言い切る前に一息。",
        michi: "開放性を小さく試すと楽になる。",
        you: "一緒に一歩なら踏み出せる。",
      },
    });

    expect(card.portraitSrc).toBe("/images/hall/you.webp");
    expect(card.specialistLabel).toContain("陽");
    expect(card.coreLine).toContain("明るさは逃げではなく選択です");
    expect(card.comparisons).toHaveLength(4);
    expect(card.shareText).toContain("4キャラ見立て:");
    expect(card.shareText).toContain("人間関係");
    expect(card.shareText).not.toMatch(/<script>/i);
  });

  it("XSS っぽい入力でも生 HTML を組み立てない", () => {
    const card = buildHallShareCard({
      topic: "<img src=x onerror=alert(1)>",
      specialistId: "sei",
      integratedAdvice: "核心の一言: <script>alert(1)</script>",
      summaries: {
        sei: "<b>bold</b>",
      },
    });
    expect(card.shareText).toContain("<script>alert(1)</script>");
    expect(card.coreLine).toContain("<script>alert(1)</script>");
    expect(card.shareText.includes("onerror")).toBe(true);
  });
});
