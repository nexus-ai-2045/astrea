import {
  HALL_SPECIALISTS,
  type HallSpecialistId,
} from "./hall-specialists";
import { getHallPortraitSrc } from "./hall-portraits";

export type HallShareCardInput = {
  topic: string;
  specialistId: HallSpecialistId;
  integratedAdvice: string | null;
  summaries: Partial<Record<HallSpecialistId, string>>;
};

export type HallShareCardModel = {
  specialistId: HallSpecialistId;
  specialistLabel: string;
  portraitSrc: string;
  topic: string;
  coreLine: string;
  comparisons: {
    id: HallSpecialistId;
    label: string;
    excerpt: string;
  }[];
  shareText: string;
};

const CORE_HEADINGS = [
  "核心の一言",
  "核心",
  "ドキッとする一言",
] as const;

function collapseWhitespace(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}

function normalizeCandidateLine(raw: string): string {
  let line = collapseWhitespace(raw.replace(/^[\d.\-*)\s]+/, ""));
  line = line.replace(/^多くの人が感じることですが[、,]\s*/, "");
  return line;
}

function isBoilerplateLine(line: string): boolean {
  return (
    /^(寄り添い|次の一手|現実的な次の一手|統合|核心の一言|核心)/.test(line) ||
    /^わたしは AI の占い師です/.test(line) ||
    /どちらが楽そうですか[？?]?$/.test(line)
  );
}

function firstMeaningfulLine(block: string): string {
  for (const raw of block.split(/\n+/)) {
    const line = normalizeCandidateLine(raw);
    if (!line) continue;
    if (isBoilerplateLine(line)) continue;
    return line.slice(0, 120);
  }
  return "";
}

export function extractCoreLine(
  integratedAdvice: string | null | undefined,
  fallbackSummary?: string | null,
): string {
  const advice = (integratedAdvice ?? "").trim();
  if (advice) {
    for (const heading of CORE_HEADINGS) {
      const re = new RegExp(
        `${heading}[\\s　]*[:：]?\\s*([\\s\\S]*?)(?=\\n\\s*(?:寄り添い|次の一手|現実的な次の一手|見出し)|$)`,
        "i",
      );
      const matched = advice.match(re);
      if (matched?.[1]) {
        const line = firstMeaningfulLine(matched[1]);
        if (line) return line;
      }
    }
    const line = firstMeaningfulLine(advice);
    if (line) return line;
  }

  const fallback = (fallbackSummary ?? "").trim();
  if (fallback) {
    const line = firstMeaningfulLine(fallback);
    if (line) return line;
  }
  return "いまの気持ちを、短く言葉にしてみることが第一歩です。";
}

function pickComparisonExcerpt(raw: string | undefined): string {
  const text = (raw ?? "").trim();
  if (!text) return "まだ十分な対話がありません。";
  return firstMeaningfulLine(text) || "対話がまだ少ないです。";
}

export function buildHallShareCard(
  input: HallShareCardInput,
): HallShareCardModel {
  const specialist =
    HALL_SPECIALISTS.find((s) => s.id === input.specialistId) ??
    HALL_SPECIALISTS[0];
  const coreLine = extractCoreLine(
    input.integratedAdvice,
    input.summaries[specialist.id],
  );
  const comparisons = HALL_SPECIALISTS.map((s) => ({
    id: s.id,
    label: s.shortLabel,
    excerpt: pickComparisonExcerpt(input.summaries[s.id]),
  }));

  const shareText = [
    "占いの館｜アストレア",
    `担当: ${specialist.shortLabel}`,
    `テーマ: ${input.topic}`,
    "",
    `核心の一言: ${coreLine}`,
    "",
    "4キャラ見立て:",
    ...comparisons.map((c) => `- ${c.label}: ${c.excerpt}`),
  ].join("\n");

  return {
    specialistId: specialist.id,
    specialistLabel: specialist.shortLabel,
    portraitSrc: getHallPortraitSrc(specialist.id),
    topic: input.topic,
    coreLine,
    comparisons,
    shareText,
  };
}
