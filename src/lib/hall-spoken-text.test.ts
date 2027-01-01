import { describe, expect, it } from "vitest";
import {
  buildEdgeSpeakableSsml,
  extractDialogueForTts,
  tokenizeJapaneseTtsProsody,
} from "./hall-spoken-text";

describe("hall-spoken-text", () => {
  it("所作は TTS から除外される", () => {
    expect(
      extractDialogueForTts(
        "*カードを広げる* 今夜の一歩は、短い連絡からでいい。",
      ),
    ).toBe("今夜の一歩は、短い連絡からでいい。");
  });

  it("交互所作＋セリフでもセリフだけ連結", () => {
    expect(
      extractDialogueForTts(
        "*息を整える* まず聴こう。*うなずく* いい流れだね。",
      ),
    ).toBe("まず聴こう。 いい流れだね。");
  });

  it("句読点で break トークンが入る", () => {
    const tokens = tokenizeJapaneseTtsProsody("わかった。次は？");
    expect(tokens.some((t) => t.type === "break")).toBe(true);
  });

  it("SSML に prosody と voice が含まれる", () => {
    const ssml = buildEdgeSpeakableSsml("こんにちは。", {
      voiceName: "ja-JP-NanamiNeural",
      rate: "-8%",
      pitch: "-2Hz",
    });
    expect(ssml).toContain("ja-JP-NanamiNeural");
    expect(ssml).toContain("<break");
    expect(ssml).not.toContain("*");
  });
});