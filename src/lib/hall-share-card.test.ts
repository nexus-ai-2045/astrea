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

  it("担当1人のシェア文を組み立て、他キャラ見立てを含めない", () => {
    const card = buildHallShareCard({
      topic: "人間関係",
      specialistId: "you",
      integratedAdvice:
        "寄り添い: 大丈夫。\n核心の一言: 明るさは逃げではなく選択です。\n次の一手: 短い連絡を一つ。",
      summary: "一緒に一歩なら踏み出せる。",
    });

    expect(card.portraitSrc).toBe("/images/hall/you.webp");
    expect(card.specialistLabel).toContain("陽");
    expect(card.craft).toBe("タロット・オラクル");
    expect(card.coreLine).toContain("明るさは逃げではなく選択です");
    expect(card.shareText).toContain("人間関係");
    expect(card.shareText).toContain("タロット・オラクル");
    expect(card.shareText).not.toContain("4キャラ見立て");
    expect(card.shareText).not.toMatch(/コールドリーディング|ビッグファイブ|ラポール/);
  });
});
