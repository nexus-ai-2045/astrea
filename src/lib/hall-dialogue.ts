import { HALL_TARGET_TURNS } from "./hall-session";

export const HALL_DIALOGUE_PHASE_IDS = [
  "rapport",
  "listen",
  "mirror",
  "core",
  "action",
] as const;

export type HallDialoguePhaseId = (typeof HALL_DIALOGUE_PHASE_IDS)[number];

export type HallDialoguePhase = {
  id: HallDialoguePhaseId;
  turn: number;
  label: string;
  hint: string;
};

export const HALL_DIALOGUE_PHASES: readonly HallDialoguePhase[] = [
  {
    id: "rapport",
    turn: 1,
    label: "安心・ラポール",
    hint: "場をあたため、AI 開示と受容で土台をつくる",
  },
  {
    id: "listen",
    turn: 2,
    label: "聞き出し",
    hint: "相談者の言葉を広げ、いまの焦点を聴く",
  },
  {
    id: "mirror",
    turn: 3,
    label: "鏡映し",
    hint: "聞いた内容を映し返し、分かってもらえた感をつくる",
  },
  {
    id: "core",
    turn: 4,
    label: "核心の一言",
    hint: "予言ではなく、ドキッとする短い核心を渡す",
  },
  {
    id: "action",
    turn: 5,
    label: "現実的な一手",
    hint: "今夜できそうな小さな次の一手へつなぐ",
  },
] as const;

export function clampHallTurn(turnCount: number): number {
  if (!Number.isFinite(turnCount) || turnCount < 0) return 0;
  return Math.floor(turnCount);
}

export function resolveDialoguePhase(
  turnCount: number,
): HallDialoguePhase {
  const turns = clampHallTurn(turnCount);
  if (turns <= 0) return HALL_DIALOGUE_PHASES[0];
  const index = Math.min(turns, HALL_TARGET_TURNS) - 1;
  return HALL_DIALOGUE_PHASES[index] ?? HALL_DIALOGUE_PHASES[0];
}

export function nextDialoguePhase(
  turnCount: number,
): HallDialoguePhase | null {
  const turns = clampHallTurn(turnCount);
  if (turns >= HALL_TARGET_TURNS) return null;
  return HALL_DIALOGUE_PHASES[turns] ?? null;
}

export function isDialogueArcComplete(turnCount: number): boolean {
  return clampHallTurn(turnCount) >= HALL_TARGET_TURNS;
}

export function dialogueProgressRatio(turnCount: number): number {
  const turns = clampHallTurn(turnCount);
  return Math.min(turns, HALL_TARGET_TURNS) / HALL_TARGET_TURNS;
}
