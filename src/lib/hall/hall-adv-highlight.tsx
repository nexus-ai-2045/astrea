import type { ReactNode } from "react";
import { MAJOR_ARCANA } from "@/lib/tarot";

const HIGHLIGHT_TERMS = [
  ...[...MAJOR_ARCANA].map((c) => c.name),
  "持ち帰り",
  "今週",
  "今月",
  "鍵",
  "星",
  "運命",
];

export type AdvTextPart =
  | { type: "plain"; text: string }
  | { type: "gold"; text: string };

export function splitAdvHighlightParts(text: string): AdvTextPart[] {
  if (!text) return [{ type: "plain", text: "" }];
  const parts: AdvTextPart[] = [];
  let i = 0;
  while (i < text.length) {
    let earliest: { at: number; word: string } | null = null;
    for (const term of HIGHLIGHT_TERMS) {
      const at = text.indexOf(term, i);
      if (at === -1) continue;
      if (!earliest || at < earliest.at) {
        earliest = { at, word: term };
      }
    }
    if (!earliest) {
      parts.push({ type: "plain", text: text.slice(i) });
      break;
    }
    if (earliest.at > i) {
      parts.push({ type: "plain", text: text.slice(i, earliest.at) });
    }
    parts.push({ type: "gold", text: earliest.word });
    i = earliest.at + earliest.word.length;
  }
  return parts.length ? parts : [{ type: "plain", text }];
}

export function renderAdvHighlightParts(parts: AdvTextPart[]): ReactNode[] {
  return parts.map((part, index) =>
    part.type === "gold" ? (
      <span key={`g-${index}`} className="hall-adv-gold">
        {part.text}
      </span>
    ) : (
      <span key={`p-${index}`}>{part.text}</span>
    ),
  );
}