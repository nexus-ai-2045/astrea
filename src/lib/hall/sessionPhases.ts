import type { HallSpecialistId } from "@/lib/hall-specialists";

/** 標準は 10 往復（約10分・8〜10往復セッション） */
export type HallSessionModeId = "standard" | "extended";

export type HallSessionModeConfig = {
  id: HallSessionModeId;
  targetTurns: number;
  /** 2 回目の占術を挿入するユーザー往復目（拡張のみ） */
  secondDivinationAfterUserTurn: number | null;
};

export const HALL_SESSION_MODES: Record<
  HallSessionModeId,
  HallSessionModeConfig
> = {
  standard: {
    id: "standard",
    targetTurns: 10,
    secondDivinationAfterUserTurn: 7,
  },
  extended: {
    id: "extended",
    targetTurns: 10,
    secondDivinationAfterUserTurn: 7,
  },
};

export const DEFAULT_HALL_SESSION_MODE: HallSessionModeId = "standard";

export function hallTargetTurns(
  mode: HallSessionModeId = DEFAULT_HALL_SESSION_MODE,
): number {
  return HALL_SESSION_MODES[mode].targetTurns;
}

/** 既存 import 互換 */
export const HALL_TARGET_TURNS = hallTargetTurns("standard");

export type HallExpressionSlot =
  | "neutral"
  | "serious"
  | "warm"
  | "surprised";

export type HallPropSlot =
  | "none"
  | "crystal"
  | "tarot"
  | "palm"
  | "tea";

export type HallConsultationPhaseId =
  | "theme"
  | "first-reading"
  | "second-reading"
  | "summary";

export type HallConsultationPhase = {
  id: HallConsultationPhaseId;
  label: string;
};

const PHASE_LABELS: Record<HallConsultationPhaseId, string> = {
  theme: "相談テーマ",
  "first-reading": "第一の鑑定",
  "second-reading": "深掘り・第二の鑑定",
  summary: "鑑定のまとめ",
};

export function resolveHallConsultationPhase(options: {
  turnCount: number;
  targetTurns: number;
  readingComplete: boolean;
}): HallConsultationPhase {
  const turns = Math.max(0, Math.floor(options.turnCount));
  const target = Math.max(1, options.targetTurns);
  if (options.readingComplete || turns >= target) {
    return { id: "summary", label: PHASE_LABELS.summary };
  }
  if (turns <= 0) {
    return { id: "theme", label: PHASE_LABELS.theme };
  }
  const firstEnd = Math.min(3, Math.max(1, Math.ceil(target * 0.3)));
  if (turns <= firstEnd) {
    return { id: "first-reading", label: PHASE_LABELS["first-reading"] };
  }
  return { id: "second-reading", label: PHASE_LABELS["second-reading"] };
}

/** 表情差分スロット（アート到着後に UI が参照） */
export function defaultExpressionSlotForPhase(
  phase: HallConsultationPhaseId,
): HallExpressionSlot {
  switch (phase) {
    case "theme":
      return "neutral";
    case "first-reading":
      return "warm";
    case "second-reading":
      return "serious";
    case "summary":
      return "warm";
    default: {
      const _exhaustive: never = phase;
      return _exhaustive;
    }
  }
}

export function defaultPropSlotForSpecialist(
  specialistId: HallSpecialistId,
): HallPropSlot {
  switch (specialistId) {
    case "you":
      return "tarot";
    case "tesou":
      return "palm";
    case "sei":
      return "crystal";
    case "michi":
      return "tea";
    case "dou":
      return "none";
    default: {
      const _exhaustive: never = specialistId;
      return _exhaustive;
    }
  }
}