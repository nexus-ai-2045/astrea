"use client";

import { useState } from "react";
import {
  HALL_TITLE_BG_CLEAN,
  HALL_TITLE_BG_FALLBACK,
} from "@/lib/hall/hall-title-assets";

type HallTitleScreenProps = {
  onEnter: () => void;
};

export default function HallTitleScreen({ onEnter }: HallTitleScreenProps) {
  const [bgSrc, setBgSrc] = useState(HALL_TITLE_BG_CLEAN);

  return (
    <div className="hall-title-screen relative flex min-h-[100dvh] flex-col items-center justify-end overflow-hidden pb-[max(2rem,env(safe-area-inset-bottom))]">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={bgSrc}
        alt=""
        className="hall-title-screen__bg"
        aria-hidden="true"
        onError={() => {
          if (bgSrc !== HALL_TITLE_BG_FALLBACK) {
            setBgSrc(HALL_TITLE_BG_FALLBACK);
          }
        }}
      />
      <div className="hall-title-screen__veil" aria-hidden="true" />
      <div className="hall-soft-rise relative z-10 mb-10 flex w-full max-w-lg flex-col items-center gap-6 px-6 text-center">
        <p className="text-[11px] tracking-[0.35em] text-[#e8dcc8]/90">
          ASTREA
        </p>
        <h1 className="text-2xl font-medium tracking-[0.12em] text-[#f7edd8] sm:text-3xl">
          夜の占いの館
        </h1>
        <p className="max-w-sm text-xs leading-relaxed text-[#d7c6aa]/95">
          静けさの中で、星と言葉がほどける廊下へ。
        </p>
        <button
          type="button"
          className="hall-btn active:scale-[0.98] border border-[#e8c48c] bg-[#e8c48c]/90 px-8 py-2.5 text-sm tracking-wide text-[#1b1410] shadow-[0_0_24px_rgba(232,196,140,0.15)]"
          onClick={onEnter}
        >
          館に入る
        </button>
      </div>
    </div>
  );
}