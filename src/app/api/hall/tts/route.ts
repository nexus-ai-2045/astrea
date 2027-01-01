import { NextRequest } from "next/server";
import { extractSpokenDialogue } from "@/lib/tts";
import {
  assertNoSecretLeak,
  buildWebSpeechFallbackResponse,
  readHallTtsEnv,
  resolveGeminiTtsModel,
  resolveHallTtsMode,
  type HallTtsJsonResponse,
} from "@/lib/hall-tts-server";
import { MAX_MESSAGE_CHARS } from "@/lib/validation";

export const runtime = "nodejs";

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

async function synthesizeViaGemini(
  apiKey: string,
  model: string,
  spokenText: string,
): Promise<HallTtsJsonResponse | null> {
  try {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [
          {
            role: "user",
            parts: [{ text: spokenText }],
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

/**
 * 本命 TTS 受け口。優先: LOCAL_TTS_URL → GEMINI_API_KEY → web-speech フォールバック。
 * 未設定でもクライアントはエラーにせず Web Speech へ落ちる。
 */
export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return badRequest("invalid JSON body");
  }
  const payload = (body ?? {}) as { text?: unknown };
  if (typeof payload.text !== "string") {
    return badRequest("text must be a string");
  }
  if (payload.text.length > MAX_MESSAGE_CHARS) {
    return badRequest(`text must be ${MAX_MESSAGE_CHARS} characters or fewer`);
  }

  const spokenText = extractSpokenDialogue(payload.text);
  const env = readHallTtsEnv();
  const mode = resolveHallTtsMode(env);

  if (!spokenText) {
    return safeJson(buildWebSpeechFallbackResponse(""));
  }

  if (mode === "local" && env.localTtsUrl) {
    const local = await synthesizeViaLocal(env.localTtsUrl.trim(), spokenText);
    if (local) return safeJson(local);
  }

  if (
    (mode === "gemini" || mode === "local") &&
    env.geminiApiKey?.trim()
  ) {
    const gemini = await synthesizeViaGemini(
      env.geminiApiKey.trim(),
      resolveGeminiTtsModel(env),
      spokenText,
    );
    if (gemini) return safeJson(gemini);
  }

  // 未設定 / 上流失敗時はクライアント側 Web Speech へ
  return safeJson(buildWebSpeechFallbackResponse(spokenText), 200);
}
