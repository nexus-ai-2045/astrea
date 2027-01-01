"use client";

import { resolveHallConsultationPhase } from "@/lib/hall/sessionPhases";

type HallPhasePillProps = {
  turnCount: number;
  targetTurns: number;
  readingComplete: boolean;
};

export default function HallPhasePill({
  turnCount,
  targetTurns,
  readingComplete,
}: HallPhasePillProps) {
  const phase = resolveHallConsultationPhase({
    turnCount,
    targetTurns,
    readingComplete,
  });
  return (
    <p
      className="hall-phase-pill inline-flex items-center rounded-full border border-[#e8c48c]/25 bg-black/30 px-2.5 py-0.5 text-[10px] tracking-[0.14em] text-[#e8dcc8]"
      aria-label={`現在の章: ${phase.label}`}
    >
      {phase.label}
    </p>
  );
}