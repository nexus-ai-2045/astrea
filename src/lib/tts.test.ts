import { describe, expect, it } from "vitest";
import {
  extractSpokenDialogue,
  WebSpeechTtsProvider,
  getDefaultTtsProvider,
} from "./tts";

describe("extractSpokenDialogue", () => {
  it("ト書きを除きセリフだけを返す", () => {
    expect(
      extractSpokenDialogue(
        "（カードをそっと机に並べて、あなたの目をまっすぐ見る）今夜の札は、迷いの手前を照らしています。",
      ),
    ).toBe("今夜の札は、迷いの手前を照らしています。");
  });

  it("半角カッコとアスタリスクも除外する", () => {
    expect(
      extractSpokenDialogue("(灯を近づける)*息を整えて* いまの気持ちを聞かせて。"),
    ).toBe("いまの気持ちを聞かせて。");
  });

  it("装飾記号を読み上げから除く", () => {
    expect(extractSpokenDialogue("「大丈夫」だよ〜 *smile*")).toBe(
      "大丈夫 だよ〜",
    );
  });

  it("ト書きだけのとき空文字", () => {
    expect(extractSpokenDialogue("（静かに会釈する）")).toBe("");
  });
});

describe("WebSpeechTtsProvider", () => {
  it("node 環境では未対応として報告する", () => {
    const provider = new WebSpeechTtsProvider();
    expect(provider.id).toBe("web-speech");
    expect(provider.isSupported()).toBe(false);
    expect(provider.isSpeaking()).toBe(false);
  });

  it("既定プロバイダは差し替え可能な TtsProvider", () => {
    const provider = getDefaultTtsProvider();
    expect(provider.id).toBe("web-speech");
    expect(typeof provider.speak).toBe("function");
    expect(typeof provider.stop).toBe("function");
  });
});
