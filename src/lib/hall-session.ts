// 館セッションの入出力境界。API と UI が共有する形。

import {
  DEFAULT_BIG_FIVE_QUESTIONS,
  neutralBigFiveAnswers,
  scoreBigFive,
  type BigFiveAnswers,
  type BigFiveScores,
} from "./big-five";
import { hallEffectiveTargetTurns } from "./hall/hall-extension-sets";
import {
  parseEntryJson,
  type HallEntryExtras,
} from "./hall-entry";
import {
  getHallSpecialist,
  isHallSpecialistId,
  type HallSpecialistId,
} from "./hall-specialists";
import { calculateSaju, type SajuResult } from "./saju";

export { HALL_TARGET_TURNS } from "./hall/sessionPhases";

export type BloodType = "A" | "B" | "O" | "AB" | "unknown";

export function parseBloodType(value: unknown): BloodType | null {
  if (value === undefined || value === null || value === "") return "unknown";
  if (typeof value !== "string") return null;
  const v = value.trim().toUpperCase();
  if (v === "A" || v === "B" || v === "O" || v === "AB") return v;
  if (v === "UNKNOWN" || v === "未申告") return "unknown";
  return null;
}

const BIRTH_RE = /^\d{4}-\d{2}-\d{2}$/;

export function parseBirthDateInput(value: unknown): string | null {
  if (typeof value !== "string" || !BIRTH_RE.test(value)) return null;
  const [y, m, d] = value.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (
    dt.getUTCFullYear() !== y ||
    dt.getUTCMonth() !== m - 1 ||
    dt.getUTCDate() !== d
  ) {
    return null;
  }
  return value;
}

export function parseTopic(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const topic = value.trim();
  if (!topic || topic.length > 200) return null;
  return topic;
}

export function parseBigFiveAnswersInput(
  value: unknown,
): BigFiveAnswers | null {
  if (value === undefined || value === null) {
    return neutralBigFiveAnswers();
  }
  if (value === "preset-neutral") {
    return neutralBigFiveAnswers();
  }
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return null;
  }
  const raw = value as Record<string, unknown>;
  const answers: BigFiveAnswers = {};
  for (const q of DEFAULT_BIG_FIVE_QUESTIONS) {
    const n = raw[q.id];
    if (typeof n !== "number" || !Number.isFinite(n)) return null;
    answers[q.id] = n;
  }
  try {
    scoreBigFive(answers);
  } catch {
    return null;
  }
  return answers;
}

export type HallPublicSession = {
  id: string;
  birthDate: string;
  bloodType: string | null;
  topic: string;
  activeSpecialist: HallSpecialistId;
  saju: SajuResult;
  bigFive: BigFiveScores;
  entry: HallEntryExtras;
  messages: {
    role: "user" | "assistant";
    content: string;
    specialistId?: HallSpecialistId;
  }[];
  summaries: Partial<Record<HallSpecialistId, string>>;
  integratedAdvice: string | null;
  turnCountBySpecialist: Record<HallSpecialistId, number>;
  specialist: ReturnType<typeof getHallSpecialist>;
  targetTurns: number;
};

export function countTurnsBySpecialist(
  messages: { role: string; specialistId?: string }[],
): Record<HallSpecialistId, number> {
  const counts: Record<HallSpecialistId, number> = {
    sei: 0,
    dou: 0,
    michi: 0,
    you: 0,
    tesou: 0,
  };
  for (const m of messages) {
    if (m.role !== "user") continue;
    if (!isHallSpecialistId(m.specialistId)) continue;
    counts[m.specialistId] += 1;
  }
  return counts;
}

export function buildPublicHallSession(input: {
  id: string;
  birthDate: string;
  bloodType: string | null;
  topic: string;
  activeSpecialist: string;
  sajuJson: string;
  bigFiveJson: string;
  entryJson?: string | null;
  messages: {
    role: "user" | "assistant";
    content: string;
    specialistId?: string;
  }[];
  summaries: Record<string, string>;
  integratedAdvice: string | null;
}): HallPublicSession {
  const activeSpecialist = isHallSpecialistId(input.activeSpecialist)
    ? input.activeSpecialist
    : "sei";
  const saju = JSON.parse(input.sajuJson) as SajuResult;
  const bigFive = JSON.parse(input.bigFiveJson) as BigFiveScores;
  const messages = input.messages.map((m) => ({
    role: m.role,
    content: m.content,
    specialistId: isHallSpecialistId(m.specialistId)
      ? m.specialistId
      : undefined,
  }));
  const summaries: Partial<Record<HallSpecialistId, string>> = {};
  for (const [k, v] of Object.entries(input.summaries)) {
    if (isHallSpecialistId(k)) summaries[k] = v;
  }
  const entry = parseEntryJson(input.entryJson);
  const targetTurns = hallEffectiveTargetTurns(entry.extensionSets);
  return {
    id: input.id,
    birthDate: input.birthDate,
    bloodType: input.bloodType,
    topic: input.topic,
    activeSpecialist,
    saju,
    bigFive,
    entry,
    messages,
    summaries,
    integratedAdvice: input.integratedAdvice,
    turnCountBySpecialist: countTurnsBySpecialist(messages),
    specialist: getHallSpecialist(activeSpecialist),
    targetTurns,
  };
}

export function deriveSpecialistSummary(
  messages: {
    role: "user" | "assistant";
    content: string;
    specialistId?: string;
  }[],
  specialistId: HallSpecialistId,
): string {
  const related = messages.filter(
    (m) => m.specialistId === specialistId || m.role === "user",
  );
  const assistant = related.filter(
    (m) => m.role === "assistant" && m.specialistId === specialistId,
  );
  if (assistant.length === 0) return "";
  const last = assistant[assistant.length - 1]?.content ?? "";
  return last.slice(0, 400);
}
