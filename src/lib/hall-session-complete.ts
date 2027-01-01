// 5 往復目完了後の「鑑定終了」判定。ダラダラ続けずまとめへ誘導する。

import { isDialogueArcComplete } from "./hall-dialogue";
import { hallEffectiveTargetTurns } from "./hall/hall-extension-sets";
import { HALL_TARGET_TURNS } from "./hall-session";

export function sessionTargetTurns(extensionSets = 0): number {
  return hallEffectiveTargetTurns(extensionSets);
}

export function isHallReadingComplete(
  turnCount: number,
  targetTurns: number = HALL_TARGET_TURNS,
): boolean {
  return isDialogueArcComplete(turnCount, targetTurns);
}

export function hallReadingCompleteCopy(
  turnCount: number,
  targetTurns: number = HALL_TARGET_TURNS,
): {
  title: string;
  body: string;
  summaryCta: string;
} | null {
  if (!isHallReadingComplete(turnCount, targetTurns)) return null;
  return {
    title: "鑑定終了",
    body: `${targetTurns} 往復の対話が区切りです。今日のまとめとカードを見て、余韻を持ち帰ってください。`,
    summaryCta: "鑑定のまとめとカードを見る",
  };
}
