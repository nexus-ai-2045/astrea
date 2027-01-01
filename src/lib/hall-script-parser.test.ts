import { describe, expect, it } from "vitest";
import { parseHallScript } from "./hall-script-parser";

describe("parseHallScript", () => {
  it("全角カッコのト書きとセリフを分割する", () => {
    const segments = parseHallScript(
      "（カードをそっと机に並べて、あなたの目をまっすぐ見る）今夜の札は、迷いの手前を照らしています。",
    );
    expect(segments).toEqual([
      {
        kind: "narration",
        text: "カードをそっと机に並べて、あなたの目をまっすぐ見る",
      },
      {
        kind: "dialogue",
        text: "今夜の札は、迷いの手前を照らしています。",
      },
    ]);
  });

  it("半角カッコとアスタリスク囲みもト書きとして扱う", () => {
    const segments = parseHallScript(
      "(微笑んで灯を近づける)*静かに息を整えて* いまの気持ちを聞かせて。",
    );
    // 隣接ト書きは結合される
    expect(segments).toEqual([
      {
        kind: "narration",
        text: "微笑んで灯を近づける 静かに息を整えて",
      },
      { kind: "dialogue", text: "いまの気持ちを聞かせて。" },
    ]);
  });

  it("ト書きだけの文も扱う", () => {
    expect(parseHallScript("（静かに会釈する）")).toEqual([
      { kind: "narration", text: "静かに会釈する" },
    ]);
  });

  it("セリフだけの文は dialogue 1 件", () => {
    expect(parseHallScript("今夜はゆっくり話しましょう。")).toEqual([
      { kind: "dialogue", text: "今夜はゆっくり話しましょう。" },
    ]);
  });

  it("空文字は空配列", () => {
    expect(parseHallScript("")).toEqual([]);
    expect(parseHallScript("   ")).toEqual([]);
  });

  it("隣接する同種セグメントを結合する", () => {
    const segments = parseHallScript(
      "（一歩近づく）（ランプを置く）こんにちは。 ようこそ。",
    );
    expect(segments).toEqual([
      { kind: "narration", text: "一歩近づく ランプを置く" },
      { kind: "dialogue", text: "こんにちは。 ようこそ。" },
    ]);
  });
});
