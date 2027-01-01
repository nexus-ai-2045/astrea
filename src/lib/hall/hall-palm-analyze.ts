import type { PalmLineHints } from "@/lib/hall/hall-palm-client";
import { defaultPalmLineHintsFromFeatures } from "@/lib/hall/hall-palm-client";
import type { HallPalmFeatures } from "@/lib/hall-palm";

/**
 * セッション内のみの画像解析スタブ（永続保存なし）。
 * 実画像は保持せず、線読み用テキストだけ返す。
 */
export function analyzePalmImageForSession(options: {
  imageBase64?: string | null;
  palmFeatures?: HallPalmFeatures;
}): PalmLineHints | null {
  if (!options.imageBase64?.trim()) {
    return null;
  }
  const feats = options.palmFeatures ?? {};
  const hints = defaultPalmLineHintsFromFeatures({
    life: feats.life,
    head: feats.head,
    heart: feats.heart,
  });
  return {
    ...hints,
    fateLine:
      "運命線は写真から淡く読み取れます（セッション内のみ・永続保存なし）",
  };
}