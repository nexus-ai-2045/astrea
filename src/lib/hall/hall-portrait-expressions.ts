import type { HallSpecialistId } from "@/lib/hall-specialists";
import {
  defaultExpressionSlotForPhase,
  type HallConsultationPhaseId,
  type HallExpressionSlot,
} from "./sessionPhases";
import { getHallPortraitSrc } from "@/lib/hall-portraits";

const EXPRESSION_SRC: Partial<
  Record<HallSpecialistId, Partial<Record<HallExpressionSlot, string>>>
> = {
  sei: {
    neutral: "/images/portraits/astrea-v4.jpg",
    serious: "/images/portraits/astrea-serious.jpg",
    warm: "/images/portraits/astrea-warm.jpg",
  },
  you: {
    neutral: "/images/hall/you.webp",
    serious: "/images/portraits/gal-serious.jpg",
    surprised: "/images/portraits/gal-surprised.jpg",
    warm: "/images/portraits/gal-surprised.jpg",
  },
};

const SURPRISE_HINT_RE =
  /驚|びっくり|まさか|えっ|！{1,2}|！？|!\?|共感して|胸が|涙/;

export function detectSurpriseTone(text: string): boolean {
  return SURPRISE_HINT_RE.test(text);
}

export function resolveHallExpressionSlot(options: {
  specialistId: HallSpecialistId;
  phaseId: HallConsultationPhaseId;
  latestAssistantText?: string;
}): HallExpressionSlot {
  const base = defaultExpressionSlotForPhase(options.phaseId);
  if (options.specialistId === "you") {
    if (detectSurpriseTone(options.latestAssistantText ?? "")) {
      return "surprised";
    }
    if (options.phaseId === "summary") return "warm";
  }
  if (options.specialistId === "sei" && options.phaseId === "second-reading") {
    return "serious";
  }
  return base;
}

export function resolveHallPortraitForExpression(
  specialistId: HallSpecialistId,
  slot: HallExpressionSlot,
): string {
  const map = EXPRESSION_SRC[specialistId];
  const fromSlot = map?.[slot] ?? map?.neutral;
  if (fromSlot) return fromSlot;
  return getHallPortraitSrc(specialistId);
}