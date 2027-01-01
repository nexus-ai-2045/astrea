/** OpenAI 互換 `POST /v1/audio/speech`（Irodori-TTS Server 等） */

export type LocalOpenAiTtsEnv = {
  localTtsUrl: string;
  model?: string | null;
  voice?: string | null;
};

export function readLocalOpenAiTtsEnv(
  source: NodeJS.ProcessEnv = process.env,
): LocalOpenAiTtsEnv | null {
  const localTtsUrl = source.LOCAL_TTS_URL?.trim();
  if (!localTtsUrl) return null;
  return {
    localTtsUrl,
    model: source.LOCAL_TTS_MODEL?.trim() ?? "tts-1",
    voice: source.LOCAL_TTS_VOICE?.trim() ?? "alloy",
  };
}

export function resolveOpenAiSpeechEndpoint(baseUrl: string): string {
  const trimmed = baseUrl.replace(/\/$/, "");
  if (trimmed.endsWith("/v1/audio/speech")) return trimmed;
  if (trimmed.endsWith("/v1")) return `${trimmed}/audio/speech`;
  return `${trimmed}/v1/audio/speech`;
}

export async function synthesizeOpenAiCompatibleSpeech(
  env: LocalOpenAiTtsEnv,
  spokenText: string,
): Promise<{ audioBase64: string; mimeType: string } | null> {
  const endpoint = resolveOpenAiSpeechEndpoint(env.localTtsUrl);
  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: env.model ?? "tts-1",
        voice: env.voice ?? "alloy",
        input: spokenText,
        response_format: "mp3",
      }),
    });
    if (!res.ok) return null;
    const contentType = res.headers.get("content-type") ?? "";
    if (contentType.includes("application/json")) {
      const data = (await res.json()) as {
        audioBase64?: string;
        mimeType?: string;
        audio_base64?: string;
        mime_type?: string;
      };
      const audioBase64 = data.audioBase64 ?? data.audio_base64;
      if (!audioBase64) return null;
      return {
        audioBase64,
        mimeType: data.mimeType ?? data.mime_type ?? "audio/mpeg",
      };
    }
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.byteLength === 0) return null;
    return {
      audioBase64: buf.toString("base64"),
      mimeType: contentType || "audio/mpeg",
    };
  } catch {
    return null;
  }
}