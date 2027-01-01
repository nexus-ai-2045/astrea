import { describe, expect, it, afterEach } from "vitest";
import {
  HALL_EDGE_VOICE_BY_SPECIALIST,
  resolveHallEdgeVoicePreset,
  setHallEdgeTtsSynthForTests,
  synthesizeHallEdgeTts,
} from "./hall-edge-tts";

describe("hall edge tts", () => {
  afterEach(() => {
    setHallEdgeTtsSynthForTests(null);
  });

  it("5 キャラに voice プリセットがある", () => {
    for (const id of ["sei", "dou", "michi", "you", "tesou"] as const) {
      expect(HALL_EDGE_VOICE_BY_SPECIALIST[id].voiceName).toMatch(
        /^ja-JP-/,
      );
    }
    expect(resolveHallEdgeVoicePreset("michi").voiceName).toBe(
      "ja-JP-KeitaNeural",
    );
  });

  it("ネットワークなしでモック合成できる", async () => {
    setHallEdgeTtsSynthForTests(async () => Buffer.from("fake-audio"));
    const result = await synthesizeHallEdgeTts("こんにちは", "sei");
    expect(result?.audioBase64).toBeTruthy();
    expect(result?.mimeType).toBe("audio/mpeg");
  });
});