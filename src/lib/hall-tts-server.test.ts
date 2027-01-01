import { describe, expect, it } from "vitest";
import {
  assertNoSecretLeak,
  buildWebSpeechFallbackResponse,
  DEFAULT_GEMINI_TTS_MODEL,
  resolveGeminiTtsModel,
  resolveHallTtsMode,
} from "./hall-tts-server";

describe("館 TTS サーバ優先判定", () => {
  it("LOCAL_TTS_URL を最優先する", () => {
    expect(
      resolveHallTtsMode({
        localTtsUrl: "http://127.0.0.1:8080/tts",
        geminiApiKey: "secret",
      }),
    ).toBe("local");
  });

  it("Gemini キーがあれば gemini モード", () => {
    expect(
      resolveHallTtsMode({
        localTtsUrl: null,
        geminiApiKey: "secret",
        geminiTtsModel: "custom-model",
      }),
    ).toBe("gemini");
    expect(
      resolveGeminiTtsModel({
        geminiApiKey: "secret",
        geminiTtsModel: "custom-model",
      }),
    ).toBe("custom-model");
    expect(resolveGeminiTtsModel({})).toBe(DEFAULT_GEMINI_TTS_MODEL);
  });

  it("未設定なら web-speech フォールバック", () => {
    expect(resolveHallTtsMode({})).toBe("web-speech-fallback");
    const res = buildWebSpeechFallbackResponse("今夜の一歩");
    expect(res).toEqual({
      fallback: "web-speech",
      spokenText: "今夜の一歩",
      provider: "web-speech",
    });
  });

  it("レスポンスへ API キーを混ぜない", () => {
    const env = { geminiApiKey: "super-secret-key-xyz" };
    expect(assertNoSecretLeak("ok body", env)).toBe(true);
    expect(assertNoSecretLeak("leak super-secret-key-xyz here", env)).toBe(
      false,
    );
  });
});
