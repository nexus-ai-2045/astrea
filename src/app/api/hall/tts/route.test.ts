import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/rate-limit", () => ({
  clientFingerprint: () => "test-fingerprint",
  consumeRateLimit: vi.fn(async () => ({
    allowed: true,
    remaining: 10,
    retryAfterSeconds: 0,
  })),
  tooManyRequests: () =>
    Response.json({ error: "rate limited" }, { status: 429 }),
}));

vi.mock("@/lib/hall/hall-edge-tts", () => ({
  synthesizeHallEdgeTts: vi.fn(async () => null),
}));

vi.mock("@/lib/hall-tts-server", () => ({
  assertNoSecretLeak: () => true,
  buildWebSpeechFallbackResponse: (spokenText: string) => ({
    fallback: "web-speech",
    spokenText,
    provider: "web-speech",
  }),
  readHallTtsEnv: () => ({}),
  resolveGeminiTtsModel: () => "model",
  resolveHallTtsMode: () => "web-speech-fallback",
}));

import { POST, TTS_MAX_TEXT_CHARS } from "./route";
import { consumeRateLimit } from "@/lib/rate-limit";

function req(body: unknown): Request {
  return new Request("http://localhost/api/hall/tts", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

describe("POST /api/hall/tts 保護", () => {
  beforeEach(() => {
    vi.mocked(consumeRateLimit).mockClear();
  });

  it("空文字・非文字列を拒否する", async () => {
    const empty = await POST(req({ text: "   " }) as never);
    expect(empty.status).toBe(400);

    const bad = await POST(req({ text: 123 }) as never);
    expect(bad.status).toBe(400);
  });

  it("長すぎる本文を拒否する", async () => {
    const res = await POST(
      req({ text: "あ".repeat(TTS_MAX_TEXT_CHARS + 1) }) as never,
    );
    expect(res.status).toBe(400);
  });

  it("正常時はレート制限を消費して web-speech へ落ちる", async () => {
    const res = await POST(req({ text: "*微笑む* 今夜の一手だよ" }) as never);
    expect(res.status).toBe(200);
    const json = (await res.json()) as { spokenText: string; provider: string };
    expect(json.provider).toBe("web-speech");
    expect(json.spokenText).not.toContain("微笑む");
    expect(json.spokenText).toContain("今夜の一手");
    expect(consumeRateLimit).toHaveBeenCalled();
  });
});
