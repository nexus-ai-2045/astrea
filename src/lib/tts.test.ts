import { describe, expect, it } from "vitest";
import {
  extractSpokenDialogue,
  HallApiTtsProvider,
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

  it("心情・情景のト書きは読み上げから完全除外", () => {
    expect(
      extractSpokenDialogue(
        "（胸の奥がざわつくのを隠すように微笑む）*遠くの鐘が小さく鳴る* 大丈夫、一緒に見よう。",
      ),
    ).toBe("大丈夫、一緒に見よう。");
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

describe("TTS providers", () => {
  it("WebSpeech は node で未対応", () => {
    const provider = new WebSpeechTtsProvider();
    expect(provider.id).toBe("web-speech");
    expect(provider.isSupported()).toBe(false);
  });

  it("既定は Hall API 優先プロバイダ", () => {
    const provider = getDefaultTtsProvider();
    expect(provider.id).toBe("hall-api");
    expect(provider).toBeInstanceOf(HallApiTtsProvider);
  });
});
