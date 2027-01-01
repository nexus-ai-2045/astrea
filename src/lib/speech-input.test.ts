import { describe, expect, it } from "vitest";
import { createSpeechInputSession, isSpeechInputSupported } from "./speech-input";

describe("speech-input", () => {
  it("node 環境では未対応として静かに無効化する", () => {
    expect(isSpeechInputSupported()).toBe(false);
    expect(
      createSpeechInputSession({
        onResult: () => undefined,
      }),
    ).toBeNull();
  });
});
