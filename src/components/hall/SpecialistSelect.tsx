"use client";

import Image from "next/image";
import { useState } from "react";
import {
  getHallPortraitSrcCandidates,
  getHallPortraitTone,
  HALL_PORTRAIT_FALLBACK,
} from "@/lib/hall-portraits";
import {
  HALL_SPECIALISTS,
  type HallSpecialist,
  type HallSpecialistId,
} from "@/lib/hall-specialists";

type SpecialistSelectProps = {
  value: HallSpecialistId;
  onChange: (id: HallSpecialistId) => void;
  specialists?: readonly HallSpecialist[];
};

export default function SpecialistSelect({
  value,
  onChange,
  specialists = HALL_SPECIALISTS,
}: SpecialistSelectProps) {
  const [portraitIndex, setPortraitIndex] = useState<
    Partial<Record<HallSpecialistId, number>>
  >({});
  const cols =
    specialists.length >= 5
      ? "grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5"
      : "grid-cols-2 gap-3 sm:grid-cols-4";

  return (
    <div
      role="radiogroup"
      aria-label="担当の占い師"
      className={`grid ${cols}`}
    >
      {specialists.map((s) => {
        const selected = value === s.id;
        const candidates = getHallPortraitSrcCandidates(s.id);
        const idx = Math.min(
          portraitIndex[s.id] ?? 0,
          Math.max(candidates.length - 1, 0),
        );
        const src = candidates[idx] ?? HALL_PORTRAIT_FALLBACK;
        const tone = getHallPortraitTone(s.id);
        return (
          <button
            key={s.id}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(s.id)}
            className={`group overflow-hidden border text-left transition-[border-color,background-color] duration-300 ${
              selected
                ? "border-[#e8c48c] bg-[#e8c48c]/10"
                : "border-[#6f5b45]/70 bg-[#1a1512]/40 hover:border-[#cbb89a]/70"
            }`}
          >
            <div className="relative aspect-[3/4] overflow-hidden bg-[#15110f]">
              <div className="hall-portrait-blend absolute inset-0">
                <Image
                  key={`${s.id}-${src}`}
                  src={src}
                  alt={`${s.name}の立ち絵`}
                  fill
                  sizes="(max-width:640px) 45vw, 160px"
                  className={`hall-portrait hall-portrait--${tone} object-cover object-top`}
                  onError={() =>
                    setPortraitIndex((prev) => ({
                      ...prev,
                      [s.id]: Math.min(
                        (prev[s.id] ?? 0) + 1,
                        Math.max(candidates.length - 1, 0),
                      ),
                    }))
                  }
                />
              </div>
              <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,transparent_55%,rgba(18,12,10,0.72)_100%)]" />
            </div>
            <div className="space-y-1 px-2.5 py-2">
              <div className="text-sm font-medium text-[#f3e6d0]">
                {s.shortLabel}
              </div>
              <div className="text-[11px] font-medium tracking-wide text-[#e8c48c]">
                {s.craft}
              </div>
              <div className="text-[11px] leading-relaxed text-[#b9a78a]">
                {s.blurb}
              </div>
            </div>
          </button>
        );
      })}
    </div>
  );
}
