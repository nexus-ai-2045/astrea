// 館 TTS サーバ側の優先判定。API キーはレスポンスに出さない。

export type HallTtsServerMode =
  | "local"
  | "elevenlabs"
  | "gemini"
  | "edge"
  | "web-speech-fallback";

export type HallTtsEnv = {
  localTtsUrl?: string | null;
  elevenlabsApiKey?: string | null;
  geminiApiKey?: string | null;
  geminiTtsModel?: string | null;
};

export const DEFAULT_GEMINI_TTS_MODEL =
  "gemini-2.5-flash-preview-tts";

export function resolveHallTtsMode(env: HallTtsEnv = readHallTtsEnv()): HallTtsServerMode {
  if (env.localTtsUrl?.trim()) return "local";
  if (env.elevenlabsApiKey?.trim()) return "elevenlabs";
  if (env.geminiApiKey?.trim()) return "gemini";
  return "edge";
}

export function readHallTtsEnv(
  source: NodeJS.ProcessEnv = process.env,
): HallTtsEnv {
  return {
    localTtsUrl: source.LOCAL_TTS_URL ?? null,
    elevenlabsApiKey: source.ELEVENLABS_API_KEY ?? null,
    geminiApiKey: source.GEMINI_API_KEY ?? null,
    geminiTtsModel: source.GEMINI_TTS_MODEL ?? null,
  };
}

export function resolveGeminiTtsModel(env: HallTtsEnv = readHallTtsEnv()): string {
  const custom = env.geminiTtsModel?.trim();
  return custom || DEFAULT_GEMINI_TTS_MODEL;
}

/** ログやレスポンスへキー断片が混入していないか検査する */
export function assertNoSecretLeak(
  payload: string,
  env: HallTtsEnv = readHallTtsEnv(),
): boolean {
  for (const key of [env.geminiApiKey, env.elevenlabsApiKey]) {
    const trimmed = key?.trim();
    if (trimmed && trimmed.length >= 8 && payload.includes(trimmed)) {
      return false;
    }
  }
  return true;
}

export type HallTtsJsonResponse =
  | {
      fallback: "web-speech";
      spokenText: string;
      provider: "web-speech";
    }
  | {
      spokenText: string;
      provider: "local" | "elevenlabs" | "gemini" | "edge";
      audioBase64: string;
      mimeType: string;
      voiceName?: string;
    };

export function buildWebSpeechFallbackResponse(
  spokenText: string,
): HallTtsJsonResponse {
  return {
    fallback: "web-speech",
    spokenText,
    provider: "web-speech",
  };
}