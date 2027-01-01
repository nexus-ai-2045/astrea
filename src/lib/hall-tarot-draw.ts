// 卓上スリーカード（今の空気／引っかかり／抜ける鍵）のデータ契約。

import { HALL_ENTRY_TAROT_OPTIONS } from "./hall-entry";
import type { TarotCard } from "./tarot";

export const HALL_TAROT_SLOTS = ["air", "hook", "key"] as const;
export type HallTarotSlot = (typeof HALL_TAROT_SLOTS)[number];

export const HALL_TAROT_SLOT_LABELS: Record<HallTarotSlot, string> = {
  air: "今の空気",
  hook: "引っかかり",
  key: "抜ける鍵",
};

export type HallTarotDraw = {
  slot: HallTarotSlot;
  cardNumber: number;
  cardName: string;
  isReversed: boolean;
};

/** 扇に並べる裏向き候補（5〜7 枚のうち入口デッキ） */
export function listHallTarotDeck(): readonly TarotCard[] {
  return HALL_ENTRY_TAROT_OPTIONS;
}

export function isHallTarotSlot(value: unknown): value is HallTarotSlot {
  return (
    typeof value === "string" &&
    (HALL_TAROT_SLOTS as readonly string[]).includes(value)
  );
}

export function parseHallTarotDraws(raw: unknown): HallTarotDraw[] | null {
  if (!Array.isArray(raw) || raw.length !== 3) return null;
  const usedNumbers = new Set<number>();
  const draws: HallTarotDraw[] = [];
  for (let i = 0; i < 3; i += 1) {
    const item = raw[i] as Record<string, unknown>;
    const expectedSlot = HALL_TAROT_SLOTS[i];
    if (!item || typeof item !== "object") return null;
    const slot = item.slot;
    if (slot !== expectedSlot) return null;
    if (typeof item.cardNumber !== "number" || !Number.isInteger(item.cardNumber)) {
      return null;
    }
    if (typeof item.isReversed !== "boolean") return null;
    const card = HALL_ENTRY_TAROT_OPTIONS.find((c) => c.number === item.cardNumber);
    if (!card) return null;
    if (usedNumbers.has(card.number)) return null;
    usedNumbers.add(card.number);
    draws.push({
      slot: expectedSlot,
      cardNumber: card.number,
      cardName: card.name,
      isReversed: item.isReversed,
    });
  }
  return draws;
}

export function formatHallTarotDrawsForPrompt(draws: HallTarotDraw[]): string {
  return draws
    .map((d) => {
      const orient = d.isReversed ? "逆位置" : "正位置";
      const label = HALL_TAROT_SLOT_LABELS[d.slot];
      return `- ${label}: ${d.cardName}（${orient}）`;
    })
    .join("\n");
}

/** 会話テキストから言及されたカード番号を推定（ハイライト用） */
export function detectMentionedTarotCardNumbers(
  text: string,
  draws: readonly HallTarotDraw[],
): number[] {
  const hit: number[] = [];
  for (const d of draws) {
    if (text.includes(d.cardName)) hit.push(d.cardNumber);
  }
  return hit;
}

/** 往復番号に応じた既定ハイライト枠 */
export function defaultHighlightSlotForTurn(turn: number): HallTarotSlot | null {
  if (turn <= 1) return "air";
  if (turn === 2) return "air";
  if (turn === 3) return "hook";
  if (turn <= 5) return "key";
  if (turn <= 8) return "hook";
  if (turn >= 9) return "key";
  return null;
}
