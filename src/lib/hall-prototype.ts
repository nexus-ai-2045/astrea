// 館プロトタイプ比較用の切替（?debug=1）。本番 UX の既定は v3 背景・5 人構成。

import {
  HALL_CORE_SPECIALISTS,
  HALL_SPECIALISTS,
  type HallSpecialist,
  type HallSpecialistId,
} from "./hall-specialists";

export type HallBgSource = "v3" | "legacy";
export type HallRosterMode = "five" | "four";
export type HallBgScene = "entry" | "booth";

export const DEFAULT_HALL_BG_SOURCE: HallBgSource = "v3";
export const DEFAULT_HALL_ROSTER_MODE: HallRosterMode = "five";

export const HALL_BG_V3_CURTAIN = "/images/hall/bg-hall-curtain.png";
export const HALL_BG_V3_BOOTH = "/images/hall/bg-booth-interior.png";

export const HALL_BG_SOURCE_OPTIONS: {
  id: HallBgSource;
  label: string;
}[] = [
  { id: "v3", label: "日本の占いの館 v3 背景" },
  { id: "legacy", label: "従来背景" },
];

export const HALL_ROSTER_MODE_OPTIONS: {
  id: HallRosterMode;
  label: string;
}[] = [
  { id: "five", label: "5 人（手相ブース入り）" },
  { id: "four", label: "4 人（従来構成）" },
];

export function hallBgImageForScene(
  source: HallBgSource,
  scene: HallBgScene,
): string | null {
  if (source !== "v3") return null;
  return scene === "entry" ? HALL_BG_V3_CURTAIN : HALL_BG_V3_BOOTH;
}

export function hallShellBgClassName(
  source: HallBgSource,
  scene: HallBgScene,
  bgTone: "warm" | "cool" | "deep" = "warm",
): string {
  if (source === "v3") {
    return scene === "entry"
      ? "hall-shell--bg-v3-entry"
      : "hall-shell--bg-v3-booth";
  }
  return `hall-shell--bg-${bgTone}`;
}

export function listHallSpecialistsForRoster(
  mode: HallRosterMode,
): readonly HallSpecialist[] {
  return mode === "four" ? HALL_CORE_SPECIALISTS : HALL_SPECIALISTS;
}

export function isSpecialistVisibleInRoster(
  id: HallSpecialistId,
  mode: HallRosterMode,
): boolean {
  return listHallSpecialistsForRoster(mode).some((s) => s.id === id);
}
