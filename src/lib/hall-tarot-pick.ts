// 館入口の裏向きタロット抽選。めくった 1 枚の番号と正逆をセッションへ渡す。

import { HALL_ENTRY_TAROT_OPTIONS } from "./hall-entry";
import type { TarotCard } from "./tarot";

export type HallTarotPickResult = {
  cardNumber: number;
  cardName: string;
  isReversed: boolean;
};

/** 入口で伏せて並べる札（3〜5 枚） */
export function listHallTarotPickCards(): readonly TarotCard[] {
  return HALL_ENTRY_TAROT_OPTIONS;
}

/**
 * めくり時の正逆抽選。テスト差し替え用に rng を受け取れる。
 * 0.5 未満を正位置とする。
 */
export function drawHallTarotOrientation(
  rng: () => number = Math.random,
): boolean {
  const n = rng();
  return Number.isFinite(n) ? n >= 0.5 : false;
}

export function resolveHallTarotPick(options: {
  cardNumber: number;
  isReversed: boolean;
}): HallTarotPickResult | null {
  const card = HALL_ENTRY_TAROT_OPTIONS.find((c) => c.number === options.cardNumber);
  if (!card) return null;
  return {
    cardNumber: card.number,
    cardName: card.name,
    isReversed: options.isReversed === true,
  };
}

export function hallTarotMeaningSummary(
  card: TarotCard,
  isReversed: boolean,
): string {
  return isReversed ? card.reversed : card.upright;
}

export function hallTarotOrientationLabel(isReversed: boolean): string {
  return isReversed ? "逆位置" : "正位置";
}
