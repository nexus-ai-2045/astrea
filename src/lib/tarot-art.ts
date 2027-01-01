// 大アルカナ 22 枚 — public/images/tarot/deck/ の実カード表と 1:1 対応。
// 逆位置は UI 側で rotate-180。未対応番号のみ CSS フォールバック。

const TAROT_DECK_FILENAMES: readonly string[] = [
  "00-the-fool.webp",
  "01-the-magician.webp",
  "02-the-high-priestess.webp",
  "03-the-empress.webp",
  "04-the-emperor.webp",
  "05-the-hierophant.webp",
  "06-the-lovers.webp",
  "07-the-chariot.webp",
  "08-strength.webp",
  "09-the-hermit.webp",
  "10-wheel-of-fortune.webp",
  "11-justice.webp",
  "12-the-hanged-man.webp",
  "13-death.webp",
  "14-temperance.webp",
  "15-the-devil.webp",
  "16-the-tower.webp",
  "17-the-star.webp",
  "18-the-moon.webp",
  "19-the-sun.webp",
  "20-judgement.webp",
  "21-the-world.webp",
] as const;

/** 図案が deck に揃っている大アルカナ（0〜21） */
export const AVAILABLE_TAROT_ART: number[] = TAROT_DECK_FILENAMES.map(
  (_, i) => i,
);

export function tarotDeckFilename(cardNumber: number): string | null {
  if (!Number.isInteger(cardNumber) || cardNumber < 0 || cardNumber > 21) {
    return null;
  }
  return TAROT_DECK_FILENAMES[cardNumber] ?? null;
}

/** deck 配下の図案パス。範囲外のみ null（CSS へフォールバック）。 */
export function tarotArtSrc(cardNumber: number): string | null {
  const file = tarotDeckFilename(cardNumber);
  if (!file) return null;
  return `/images/tarot/deck/${file}`;
}