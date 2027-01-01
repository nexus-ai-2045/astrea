import type { HallSpecialistId } from "@/lib/hall-specialists";

const GEMINI_STYLE: Record<HallSpecialistId, string> = {
  sei: "Speak softly and warmly in Japanese, slow pacing with gentle pauses.",
  dou: "Speak firmly and affectionately in Japanese, brisk but caring.",
  michi: "Speak as a warm elderly mentor in Japanese, unhurried and thoughtful.",
  you: "Speak brightly and friendly in Japanese, upbeat gal friend tone.",
  tesou: "Speak calmly and professionally in Japanese, quiet observant palm reader.",
};

export function geminiSpeechStyleForSpecialist(
  specialistId: HallSpecialistId | null,
): string {
  if (!specialistId) return "Speak naturally in Japanese with warm tone.";
  return GEMINI_STYLE[specialistId];
}

export function resolveGeminiTtsModelId(
  source: NodeJS.ProcessEnv = process.env,
): string {
  const custom = source.GEMINI_TTS_MODEL?.trim();
  if (custom) return custom;
  return "gemini-2.5-flash-preview-tts";
}