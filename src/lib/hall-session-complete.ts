// 5 往復目完了後の「鑑定終了」判定。ダラダラ続けずまとめへ誘導する。

import { isDialogueArcComplete } from "./hall-dialogue";
import { HALL_TARGET_TURNS } from "./hall-session";

export function isHallReadingComplete(turnCount: number): boolean {
  return isDialogueArcComplete(turnCount);
}

export function hallReadingCompleteCopy(turnCount: number): {
  title: string;
  body: string;
  summaryCta: string;
} | null {
  if (!isHallReadingComplete(turnCount)) return null;
  return {
    title: "鑑定終了",
    body: `${HALL_TARGET_TURNS} 往復の対話が区切りです。今日のまとめとカードを見て、余韻を持ち帰ってください。`,
    summaryCta: "鑑定のまとめとカードを見る",
  };
}
