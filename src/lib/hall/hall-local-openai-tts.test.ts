import { describe, expect, it } from "vitest";
import { resolveOpenAiSpeechEndpoint } from "./hall-local-openai-tts";

describe("OpenAI 互換 LOCAL_TTS_URL", () => {
  it("ベース URL から speech エンドポイントを組み立てる", () => {
    expect(resolveOpenAiSpeechEndpoint("http://tts.test")).toBe(
      "http://tts.test/v1/audio/speech",
    );
    expect(resolveOpenAiSpeechEndpoint("http://tts.test/v1")).toBe(
      "http://tts.test/v1/audio/speech",
    );
    expect(
      resolveOpenAiSpeechEndpoint("http://tts.test/v1/audio/speech"),
    ).toBe("http://tts.test/v1/audio/speech");
  });
});