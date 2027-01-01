"use client";

import Image from "next/image";
import { useState } from "react";
import {
  getHallPortraitSrc,
  getHallPortraitTone,
  HALL_PORTRAIT_FALLBACK,
} from "@/lib/hall-portraits";
import {
  HALL_SPECIALISTS,
  type HallSpecialistId,
} from "@/lib/hall-specialists";

type SpecialistSelectProps = {
  value: HallSpecialistId;
  onChange: (id: HallSpecialistId) => void;
  layout?: "grid" | "rail";
};

export default function SpecialistSelect({
  value,
  onChange,
  layout = "grid",
}: SpecialistSelectProps) {
  const [broken, setBroken] = useState<Partial<Record<HallSpecialistId, boolean>>>(
    {},
  );

  if (layout === "rail") {
    return (
      <div
        role="radiogroup"
        aria-label="担当キャラ"
        className="space-y-2"
      >
        {HALL_SPECIALISTS.map((s) => {
          const selected = value === s.id;
          const src = broken[s.id]
            ? HALL_PORTRAIT_FALLBACK
            : getHallPortraitSrc(s.id);
          const tone = getHallPortraitTone(s.id);
          return (
            <button
              key={s.id}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => onChange(s.id)}
              className={`flex w-full items-center gap-3 border px-2 py-2 text-left transition-colors duration-300 ${
                selected
                  ? "border-[#e8c48c] bg-[#e8c48c]/10"
                  : "border-[#6f5b45]/80 hover:border-[#cbb89a]/70"
              }`}
            >
              <span className="relative h-14 w-11 shrink-0 overflow-hidden bg-[#15110f]">
                <Image
                  src={src}
                  alt=""
                  fill
                  sizes="44px"
                  className={`hall-portrait hall-portrait--${tone} object-cover object-top`}
                  onError={() =>
                    setBroken((prev) =>
                      prev[s.id] ? prev : { ...prev, [s.id]: true },
                    )
                  }
                />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-medium text-[#f3e6d0]">
                  {s.shortLabel}
                </span>
                <span className="block truncate text-[11px] text-[#b9a78a]">
                  {s.blurb}
                </span>
              </span>
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div
      role="radiogroup"
      aria-label="担当キャラ"
      className="grid grid-cols-2 gap-3 sm:grid-cols-4"
    >
      {HALL_SPECIALISTS.map((s) => {
        const selected = value === s.id;
        const src = broken[s.id]
          ? HALL_PORTRAIT_FALLBACK
          : getHallPortraitSrc(s.id);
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
              <Image
                src={src}
                alt={`${s.name}の立ち絵`}
                fill
                sizes="(max-width:640px) 45vw, 160px"
                className={`hall-portrait hall-portrait--${tone} object-cover object-top`}
                onError={() =>
                  setBroken((prev) =>
                    prev[s.id] ? prev : { ...prev, [s.id]: true },
                  )
                }
              />
              <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,transparent_55%,rgba(18,12,10,0.72)_100%)]" />
            </div>
            <div className="space-y-1 px-2.5 py-2">
              <div className="text-sm font-medium text-[#f3e6d0]">
                {s.shortLabel}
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
