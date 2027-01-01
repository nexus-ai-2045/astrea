// 疑似 Live2D モーション設定。CSS + 軽量 React 状態で差し込み、本番 Live2D へ置換可能。

export type HallMotionSettings = {
  /** 呼吸・パララックス・音声連動・キャンドル光を有効化 */
  enabled: boolean;
};

export const DEFAULT_HALL_MOTION_SETTINGS: HallMotionSettings = {
  enabled: true,
};

export function hallMotionClassName(
  settings: HallMotionSettings,
  options?: { isSpeaking?: boolean },
): string {
  if (!settings.enabled) return "hall-motion hall-motion--off";
  const speaking = options?.isSpeaking ? " hall-motion--speaking" : "";
  return `hall-motion hall-motion--on${speaking}`;
}

export function shouldPreferReducedMotion(
  mediaQueryMatches: boolean | null | undefined,
): boolean {
  return mediaQueryMatches === true;
}
