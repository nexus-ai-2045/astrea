import { NextRequest } from "next/server";
import { synthesizeHallEdgeTts } from "@/lib/hall/hall-edge-tts";
import {
  geminiSpeechStyleForSpecialist,
  resolveGeminiTtsModelId,
} from "@/lib/hall/hall-gemini-tts";
import {
  readLocalOpenAiTtsEnv,
  synthesizeOpenAiCompatibleSpeech,
} from "@/lib/hall/hall-local-openai-tts";
import { extractDialogueForTts } from "@/lib/hall-spoken-text";
import {
  assertNoSecretLeak,
  buildWebSpeechFallbackResponse,
  readHallTtsEnv,
  resolveHallTtsMode,
  type HallTtsJsonResponse,
} from "@/lib/hall-tts-server";
import { isHallSpecialistId, type HallSpecialistId } from "@/lib/hall-specialists";
import {
  clientFingerprint,
  consumeRateLimit,
  tooManyRequests,
} from "@/lib/rate-limit";
import { MAX_MESSAGE_CHARS } from "@/lib/validation";

export const runtime = "nodejs";

export const TTS_RATE_LIMIT = { limit: 20, windowSeconds: 600 };
export const TTS_DAILY_PER_CLIENT = { limit: 80, windowSeconds: 86_400 };
export const TTS_MAX_TEXT_CHARS = Math.min(MAX_MESSAGE_CHARS, 2000);

function badRequest(error: string): Response {
  return Response.json({ error }, { status: 400 });
}

function safeJson(payload: HallTtsJsonResponse, status = 200): Response {
  const body = JSON.stringify(payload);
  if (!assertNoSecretLeak(body)) {
    return Response.json(buildWebSpeechFallbackResponse(payload.spokenText), {
      status: 200,
    });
  }
  return new Response(body, {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function parseSpecialistId(value: unknown): HallSpecialistId | null {
  if (typeof value !== "string") return null;
  return isHallSpecialistId(value) ? value : null;
}

async function synthesizeViaLocal(
  url: string,
  spokenText: string,
): Promise<HallTtsJsonResponse | null> {
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: spokenText, lang: "ja-JP" }),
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
      const mimeType = data.mimeType ?? data.mime_type ?? "audio/mpeg";
      if (!audioBase64) return null;
      return {
        spokenText,
        provider: "local",
        audioBase64,
        mimeType,
      };
    }
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.byteLength === 0) return null;
    return {
      spokenText,
      provider: "local",
      audioBase64: buf.toString("base64"),
      mimeType: contentType || "audio/mpeg",
    };
  } catch {
    return null;
  }
}

async function synthesizeViaElevenLabs(
  apiKey: string,
  spokenText: string,
): Promise<HallTtsJsonResponse | null> {
  try {
    const voiceId = "pNInz6obpgDQGcFmaJgB";
    const res = await fetch(
      `https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "xi-api-key": apiKey,
        },
        body: JSON.stringify({
          text: spokenText,
          model_id: "eleven_multilingual_v2",
        }),
      },
    );
    if (!res.ok) return null;
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.byteLength === 0) return null;
    return {
      spokenText,
      provider: "elevenlabs",
      audioBase64: buf.toString("base64"),
      mimeType: "audio/mpeg",
    };
  } catch {
    return null;
  }
}

async function synthesizeViaGemini(
  apiKey: string,
  model: string,
  spokenText: string,
  specialistId: HallSpecialistId | null,
): Promise<HallTtsJsonResponse | null> {
  try {
    const style = geminiSpeechStyleForSpecialist(specialistId);
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [
          {
            role: "user",
            parts: [{ text: `${style}\n\n${spokenText}` }],
          },
        ],
        generationConfig: {
          responseModalities: ["AUDIO"],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: "Kore" },
            },
          },
        },
      }),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      candidates?: Array<{
        content?: {
          parts?: Array<{
            inlineData?: { data?: string; mimeType?: string };
            inline_data?: { data?: string; mime_type?: string };
          }>;
        };
      }>;
    };
    const part = data.candidates?.[0]?.content?.parts?.[0];
    const inline = part?.inlineData ?? part?.inline_data;
    const audioBase64 = inline?.data;
    const mimeType =
      ("mimeType" in (inline ?? {})
        ? (inline as { mimeType?: string }).mimeType
        : (inline as { mime_type?: string } | undefined)?.mime_type) ??
      "audio/wav";
    if (!audioBase64) return null;
    return {
      spokenText,
      provider: "gemini",
      audioBase64,
      mimeType,
    };
  } catch {
    return null;
  }
}

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return badRequest("invalid JSON body");
  }
  const payload = (body ?? {}) as {
    text?: unknown;
    sessionId?: unknown;
    specialistId?: unknown;
  };

  if (typeof payload.text !== "string") {
    return badRequest("text must be a string");
  }
  const rawText = payload.text.trim();
  if (!rawText) {
    return badRequest("text must be a non-empty string");
  }
  if (rawText.length > TTS_MAX_TEXT_CHARS) {
    return badRequest(
      `text must be ${TTS_MAX_TEXT_CHARS} characters or fewer`,
    );
  }
  if (
    payload.sessionId !== undefined &&
    (typeof payload.sessionId !== "string" || payload.sessionId.length > 80)
  ) {
    return badRequest("sessionId must be a short string when provided");
  }

  const fingerprint = clientFingerprint(request.headers);
  const sessionKey =
    typeof payload.sessionId === "string" && payload.sessionId.trim()
      ? payload.sessionId.trim()
      : fingerprint;

  const perClient = await consumeRateLimit({
    bucket: `hall-tts:${fingerprint}`,
    limit: TTS_RATE_LIMIT.limit,
    windowSeconds: TTS_RATE_LIMIT.windowSeconds,
  });
  if (!perClient.allowed) return tooManyRequests(perClient);

  const perClientDaily = await consumeRateLimit({
    bucket: `hall-tts-daily:${fingerprint}`,
    limit: TTS_DAILY_PER_CLIENT.limit,
    windowSeconds: TTS_DAILY_PER_CLIENT.windowSeconds,
  });
  if (!perClientDaily.allowed) return tooManyRequests(perClientDaily);

  const perSession = await consumeRateLimit({
    bucket: `hall-tts-session:${sessionKey}`,
    limit: 40,
    windowSeconds: 86_400,
  });
  if (!perSession.allowed) return tooManyRequests(perSession);

  const spokenText = extractDialogueForTts(rawText);
  const specialistId = parseSpecialistId(payload.specialistId);
  const env = readHallTtsEnv();
  const mode = resolveHallTtsMode(env);

  if (!spokenText) {
    return safeJson(buildWebSpeechFallbackResponse(""));
  }

  if (mode === "local" && env.localTtsUrl) {
    const openAiEnv = readLocalOpenAiTtsEnv();
    if (openAiEnv) {
      const openAi = await synthesizeOpenAiCompatibleSpeech(
        openAiEnv,
        spokenText,
      );
      if (openAi) {
        return safeJson({
          spokenText,
          provider: "local",
          audioBase64: openAi.audioBase64,
          mimeType: openAi.mimeType,
        });
      }
    }
    const local = await synthesizeViaLocal(env.localTtsUrl.trim(), spokenText);
    if (local) return safeJson(local);
  }

  if (env.elevenlabsApiKey?.trim()) {
    const eleven = await synthesizeViaElevenLabs(
      env.elevenlabsApiKey.trim(),
      spokenText,
    );
    if (eleven) return safeJson(eleven);
  }

  if (env.geminiApiKey?.trim()) {
    const gemini = await synthesizeViaGemini(
      env.geminiApiKey.trim(),
      resolveGeminiTtsModelId(),
      spokenText,
      specialistId,
    );
    if (gemini) return safeJson(gemini);
  }

  const edge = await synthesizeHallEdgeTts(spokenText, specialistId ?? "sei");
  if (edge) {
    return safeJson({
      spokenText,
      provider: "edge",
      audioBase64: edge.audioBase64,
      mimeType: edge.mimeType,
      voiceName: edge.voiceName,
    });
  }

  return safeJson(buildWebSpeechFallbackResponse(spokenText), 200);
}