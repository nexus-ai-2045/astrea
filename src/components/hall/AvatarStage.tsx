"use client";

import Image from "next/image";

export type AvatarMode = "standing" | "live2d";

type AvatarStageProps = {
  mode: AvatarMode;
  name: string;
  onModeChange?: (mode: AvatarMode) => void;
};

export default function AvatarStage({
  mode,
  name,
  onModeChange,
}: AvatarStageProps) {
  return (
    <section
      aria-label={`${name}のアバター`}
      className="relative overflow-hidden rounded-sm border border-[#d8c4a4]/40 bg-gradient-to-b from-[#2a221c] to-[#15110f]"
    >
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_20%,rgba(232,196,140,0.18),transparent_55%)]" />
      {mode === "standing" ? (
        <Image
          src="/images/astrea-full.webp"
          alt={`${name}の立ち絵`}
          width={420}
          height={680}
          className="relative mx-auto h-[280px] w-auto object-contain object-bottom sm:h-[340px]"
          priority
        />
      ) : (
        <div className="relative flex h-[280px] flex-col items-center justify-center gap-3 px-6 text-center sm:h-[340px]">
          <p className="text-sm tracking-wide text-[#f3e6d0]">Live2D 準備中</p>
          <p className="max-w-sm text-xs leading-relaxed text-[#cbb89a]">
            差し込み先は `neku-avatar` / `neku-live2d`（例: Ayame06）。
            MVP ではモデルを同梱せず、このプレースホルダに差し替える。
          </p>
        </div>
      )}
      {onModeChange ? (
        <div className="absolute bottom-3 right-3 flex gap-1 rounded-sm bg-black/35 p-1 text-[11px]">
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
