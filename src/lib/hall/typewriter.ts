/** 1 文字あたりの表示間隔（ms）。控えめなテンポ。 */
export const HALL_TYPEWRITER_MS_PER_CHAR = 28;

export const HALL_TYPEWRITER_MIN_DELAY_MS = 12;
export const HALL_TYPEWRITER_MAX_DELAY_MS = 48;

export function hallTypewriterDelayMs(char: string): number {
  if (char === "\n" || char === "。" || char === "！" || char === "？") {
    return HALL_TYPEWRITER_MAX_DELAY_MS;
  }
  if (char === "、" || char === "…" || char === " ") {
    return HALL_TYPEWRITER_MIN_DELAY_MS;
  }
  return HALL_TYPEWRITER_MS_PER_CHAR;
}

export function shouldHallTypewriterAnimate(options: {
  isLatestAssistant: boolean;
  effectsReduced: boolean;
  prefersReducedMotion: boolean;
}): boolean {
  if (!options.isLatestAssistant) return false;
  if (options.effectsReduced || options.prefersReducedMotion) return false;
  return true;
}

export function visibleTypewriterLength(
  fullLength: number,
  displayedLength: number,
  skipToEnd: boolean,
): number {
  if (skipToEnd) return fullLength;
  return Math.min(displayedLength, fullLength);
}