"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import {
  hallPortraitFrameClassName,
  type HallPortraitSize,
} from "@/lib/hall-appearance";
import {
  getHallPortraitSrc,
  getHallPortraitTone,
  HALL_PORTRAIT_FALLBACK,
} from "@/lib/hall-portraits";
import type { HallSpecialistId } from "@/lib/hall-specialists";

export type AvatarMode = "standing" | "live2d";

type AvatarStageProps = {
  mode: AvatarMode;
  name: string;
  specialistId: HallSpecialistId;
  portraitSize?: HallPortraitSize;
  portraitVisible?: boolean;
  onModeChange?: (mode: AvatarMode) => void;
};

export default function AvatarStage({
  mode,
  name,
  specialistId,
  portraitSize = "md",
  portraitVisible = true,
  onModeChange,
}: AvatarStageProps) {
  const [broken, setBroken] = useState(false);
  useEffect(() => {
    setBroken(false);
  }, [specialistId]);
  const tone = getHallPortraitTone(specialistId);
  const src = broken
    ? HALL_PORTRAIT_FALLBACK
    : getHallPortraitSrc(specialistId);
  const frameClass = hallPortraitFrameClassName(portraitSize);

  return (
    <section
      aria-label={`${name}のアバター`}
      className="relative overflow-hidden border border-[#d8c4a4]/40 bg-gradient-to-b from-[#2a221c] to-[#15110f]"
    >
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_18%,rgba(232,196,140,0.16),transparent_58%)]" />
      {mode === "standing" ? (
        portraitVisible ? (
          <div className={frameClass}>
            <Image
              key={specialistId}
              src={src}
              alt={`${name}の立ち絵`}
              fill
              sizes="(max-width:640px) 70vw, 340px"
              className={`hall-portrait hall-portrait--${tone} object-cover object-top`}
              priority
              onError={() => setBroken(true)}
            />
            <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,transparent_62%,rgba(16,12,10,0.55)_100%)]" />
          </div>
        ) : (
          <div
            className={`${frameClass} flex items-center justify-center px-4 text-center`}
          >
            <p className="text-xs leading-relaxed text-[#b9a78a]">
              立ち絵オフ（見た目スイッチ）
            </p>
          </div>
        )
      ) : (
        <div
          className={`${frameClass} flex flex-col items-center justify-center gap-3 px-6 text-center`}
        >
          <p className="text-sm tracking-wide text-[#f3e6d0]">Live2D 準備中</p>
          <p className="max-w-sm text-xs leading-relaxed text-[#cbb89a]">
            差し込み先は `neku-avatar` / `neku-live2d`（例: Ayame06）。
            MVP ではモデルを同梱せず、このプレースホルダに差し替える。
          </p>
        </div>
      )}
      {onModeChange ? (
        <div className="absolute bottom-3 right-3 flex gap-1 bg-black/35 p-1 text-[11px]">
          <button
            type="button"
            className={`px-2 py-1 ${mode === "standing" ? "bg-[#e8c48c]/25 text-[#f7edd8]" : "text-[#b9a78a]"}`}
            onClick={() => onModeChange("standing")}
          >
            立ち絵
          </button>
          <button
            type="button"
            className={`px-2 py-1 ${mode === "live2d" ? "bg-[#e8c48c]/25 text-[#f7edd8]" : "text-[#b9a78a]"}`}
            onClick={() => onModeChange("live2d")}
          >
            Live2D
          </button>
        </div>
      ) : null}
    </section>
  );
}
