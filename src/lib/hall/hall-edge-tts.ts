import { MsEdgeTTS, OUTPUT_FORMAT } from "msedge-tts";
import { buildEdgeSpeakableSsml } from "@/lib/hall-spoken-text";
import {
  isHallSpecialistId,
  type HallSpecialistId,
} from "@/lib/hall-specialists";

export type HallEdgeVoicePreset = {
  voiceName: string;
  rate: string;
  pitch: string;
};

const JA_VOICES_KNOWN = new Set([
  "ja-JP-NanamiNeural",
  "ja-JP-KeitaNeural",
  "ja-JP-AoiNeural",
  "ja-JP-DaichiNeural",
]);

function pickVoice(preferred: string, fallback = "ja-JP-NanamiNeural"): string {
  if (JA_VOICES_KNOWN.has(preferred)) return preferred;
  return fallback;
}

export const HALL_EDGE_VOICE_BY_SPECIALIST: Record<
  HallSpecialistId,
  HallEdgeVoicePreset
> = {
  sei: {
    voiceName: pickVoice("ja-JP-NanamiNeural"),
    rate: "-8%",
    pitch: "-2Hz",
  },
  dou: {
    voiceName: pickVoice("ja-JP-AoiNeural", "ja-JP-NanamiNeural"),
    rate: "+2%",
    pitch: "-8Hz",
  },
  michi: {
    voiceName: pickVoice("ja-JP-KeitaNeural"),
    rate: "-12%",
    pitch: "-14Hz",
  },
  you: {
    voiceName: pickVoice("ja-JP-AoiNeural"),
    rate: "+10%",
    pitch: "+8Hz",
  },
  tesou: {
    voiceName: pickVoice("ja-JP-AoiNeural", "ja-JP-NanamiNeural"),
    rate: "-5%",
    pitch: "-1Hz",
  },
};

export function resolveHallEdgeVoicePreset(
  specialistId: string | null | undefined,
): HallEdgeVoicePreset {
  if (isHallSpecialistId(specialistId)) {
    return HALL_EDGE_VOICE_BY_SPECIALIST[specialistId];
  }
  return HALL_EDGE_VOICE_BY_SPECIALIST.sei;
}

export type HallEdgeSynthResult = {
  audioBase64: string;
  mimeType: string;
  voiceName: string;
};

export type EdgeTtsSynthFn = (
  spokenText: string,
  preset: HallEdgeVoicePreset,
) => Promise<Buffer | null>;

let injectSynth: EdgeTtsSynthFn | null = null;

export function setHallEdgeTtsSynthForTests(fn: EdgeTtsSynthFn | null): void {
  injectSynth = fn;
}

async function streamToBuffer(stream: NodeJS.ReadableStream): Promise<Buffer> {
  const chunks: Buffer[] = [];
  for await (const chunk of stream) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  return Buffer.concat(chunks);
}

async function defaultSynth(
  spokenText: string,
  preset: HallEdgeVoicePreset,
): Promise<Buffer | null> {
  const tts = new MsEdgeTTS({ enableLogger: false });
  await tts.setMetadata(preset.voiceName, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3);
  const ssml = buildEdgeSpeakableSsml(spokenText, preset);
  const { audioStream } = tts.rawToStream(ssml);
  try {
    const buf = await streamToBuffer(audioStream);
    tts.close();
    return buf.byteLength > 0 ? buf : null;
  } catch {
    tts.close();
    return null;
  }
}

export async function synthesizeHallEdgeTts(
  spokenText: string,
  specialistId: string | null | undefined,
): Promise<HallEdgeSynthResult | null> {
  if (!spokenText.trim()) return null;
  const preset = resolveHallEdgeVoicePreset(specialistId);
  const synth = injectSynth ?? defaultSynth;
  const buf = await synth(spokenText, preset);
  if (!buf || buf.byteLength === 0) return null;
  return {
    audioBase64: buf.toString("base64"),
    mimeType: "audio/mpeg",
    voiceName: preset.voiceName,
  };
}