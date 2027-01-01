import { HALL_DIALOGUE_PHASES } from "./hall-dialogue";
import { listHallFeedbackPublicCopy } from "./hall-feedback";
import { HALL_PALM_FEATURE_QUESTIONS } from "./hall-palm";
import { HALL_SPECIALISTS } from "./hall-specialists";

export const HALL_UI_JARGON = [
  "コールドリーディング",
  "リフレーミング",
  "ビッグファイブ",
  "ラポール",
  "バーナム",
  "レインボー",
] as const;

export const HALL_TRAIT_LABELS_SOFT = {
  openness: "新しいことへの好奇心",
  conscientiousness: "整える力",
  extraversion: "人といる元気さ",
  agreeableness: "やさしく合わせる力",
  neuroticism: "心のゆれやすさ",
} as const;

export function collectHallPublicCopy(): string[] {
  const lines: string[] = [];
  for (const s of HALL_SPECIALISTS) {
    lines.push(s.name, s.shortLabel, s.craft, s.blurb, s.teaser);
  }
  for (const p of HALL_DIALOGUE_PHASES) {
    lines.push(p.label, p.hint);
  }
  for (const q of HALL_PALM_FEATURE_QUESTIONS) {
    lines.push(q.prompt, ...q.choices.map((c) => c.label));
  }
  lines.push(...Object.values(HALL_TRAIT_LABELS_SOFT));
  lines.push(...listHallFeedbackPublicCopy());
  return lines;
}

export function findHallUiJargon(texts: string[] = collectHallPublicCopy()): string[] {
  const hits = new Set<string>();
  for (const text of texts) {
    for (const term of HALL_UI_JARGON) {
      if (text.includes(term)) hits.add(term);
    }
  }
  return [...hits];
}
