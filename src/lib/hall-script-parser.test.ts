import { describe, expect, it } from "vitest";
import {
  hallScriptAsteriskBalanced,
  parseHallScript,
} from "./hall-script-parser";

describe("parseHallScript (* のみト書き)", () => {
  it("*…* をト書き、それ以外をセリフにする", () => {
    const segments = parseHallScript(
      "*カードをそっと机に並べて、あなたの目をまっすぐ見る* 今夜の札は、迷いの手前を照らしています。",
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

  it("セリフ中の全角／半角カッコはト書きにしない（読み上げから消えない）", () => {
    const segments = parseHallScript(
      "連絡するなら（短くていいよ）一言でいい。*微笑む*",
    );
    expect(segments).toEqual([
      {
        kind: "dialogue",
        text: "連絡するなら（短くていいよ）一言でいい。",
      },
      { kind: "narration", text: "微笑む" },
    ]);
  });

  it("**強調**はト書きにせずセリフ側に残す", () => {
    const segments = parseHallScript("これは**大事**な一言だよ。");
    expect(segments).toEqual([
      { kind: "dialogue", text: "これは**大事**な一言だよ。" },
    ]);
  });

  it("所作とセリフが交互でも厳密に分離する", () => {
    const segments = parseHallScript(
      "*蝋燭の火が揺れる* 静かに聞こえる？*会釈する* そのままでいい。",
    );
    expect(segments).toEqual([
      { kind: "narration", text: "蝋燭の火が揺れる" },
      { kind: "dialogue", text: "静かに聞こえる？" },
      { kind: "narration", text: "会釈する" },
      { kind: "dialogue", text: "そのままでいい。" },
    ]);
  });

  it("ト書きだけの文も扱う", () => {
    expect(parseHallScript("*静かに会釈する*")).toEqual([
      { kind: "narration", text: "静かに会釈する" },
    ]);
  });

  it("空文字は空配列", () => {
    expect(parseHallScript("")).toEqual([]);
    expect(parseHallScript("   ")).toEqual([]);
  });

  it("アスタリスクの偶奇点検", () => {
    expect(hallScriptAsteriskBalanced("*a* b")).toBe(true);
    expect(hallScriptAsteriskBalanced("*a b")).toBe(false);
  });
});
