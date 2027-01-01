"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import {
  hallPortraitFrameClassName,
  type HallPortraitSize,
} from "@/lib/hall-appearance";
import {
  hallMotionClassName,
  shouldPreferReducedMotion,
  type HallMotionSettings,
} from "@/lib/hall-motion";
import {
  getHallPortraitSrcCandidates,
  getHallPortraitTone,
  HALL_PORTRAIT_FALLBACK,
} from "@/lib/hall-portraits";
import { resolveHallPortraitForExpression } from "@/lib/hall/hall-portrait-expressions";
import type { HallExpressionSlot } from "@/lib/hall/sessionPhases";
import type { HallSpecialistId } from "@/lib/hall-specialists";

export type AvatarMode = "standing" | "live2d";

type AvatarStageProps = {
  mode: AvatarMode;
  name: string;
  specialistId: HallSpecialistId;
  portraitSize?: HallPortraitSize;
  portraitVisible?: boolean;
  onModeChange?: (mode: AvatarMode) => void;
  /** TTS 読み上げ中。音声連動モーションへ渡す */
  isSpeaking?: boolean;
  motionSettings?: HallMotionSettings;
  /** ADV 全画面レイアウト向けに枠を広げる */
  immersive?: boolean;
  expressionSlot?: HallExpressionSlot;
};

export default function AvatarStage({
  mode,
  name,
  specialistId,
  portraitSize = "md",
  portraitVisible = true,
  onModeChange,
  isSpeaking = false,
  motionSettings = { enabled: true },
  immersive = false,
  expressionSlot = "neutral",
}: AvatarStageProps) {
  const [portraitIndex, setPortraitIndex] = useState(0);
  const [fadeFrom, setFadeFrom] = useState<string | null>(null);
  const [reduceMotion, setReduceMotion] = useState(false);
  const [parallax, setParallax] = useState({ x: 0, y: 0 });
  const stageRef = useRef<HTMLElement | null>(null);
  const prevPortraitSrcRef = useRef<string | null>(null);

  useEffect(() => {
    setPortraitIndex(0);
  }, [specialistId, expressionSlot]);

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduceMotion(shouldPreferReducedMotion(mq.matches));
    sync();
    mq.addEventListener?.("change", sync);
    return () => mq.removeEventListener?.("change", sync);
  }, []);

  const tone = getHallPortraitTone(specialistId);
  const candidates = getHallPortraitSrcCandidates(specialistId);
  const expressionSrc = resolveHallPortraitForExpression(
    specialistId,
    expressionSlot,
  );
  const src =
    portraitIndex === 0
      ? expressionSrc
      : (candidates[Math.min(portraitIndex, candidates.length - 1)] ??
        HALL_PORTRAIT_FALLBACK);

  const frameClass = immersive
    ? "relative mx-auto h-full w-full max-w-[480px]"
    : hallPortraitFrameClassName(portraitSize);
  const motionOn = motionSettings.enabled && !reduceMotion;

  useEffect(() => {
    const prev = prevPortraitSrcRef.current;
    if (prev && prev !== src && motionOn) {
      setFadeFrom(prev);
      const t = window.setTimeout(() => setFadeFrom(null), 480);
      prevPortraitSrcRef.current = src;
      return () => window.clearTimeout(t);
    }
    prevPortraitSrcRef.current = src;
    return undefined;
  }, [src, motionOn]);
  const motionClass = hallMotionClassName(
    { enabled: motionOn },
    { isSpeaking },
  );

  const onPointerMove = (event: PointerEvent<HTMLElement>) => {
    if (!motionOn || !stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    const nx = (event.clientX - rect.left) / Math.max(rect.width, 1) - 0.5;
    const ny = (event.clientY - rect.top) / Math.max(rect.height, 1) - 0.5;
    setParallax({
      x: Math.max(-1, Math.min(1, nx)) * 10,
      y: Math.max(-1, Math.min(1, ny)) * 6,
    });
  };

  const onPointerLeave = () => {
    setParallax({ x: 0, y: 0 });
  };

  return (
    <section
      ref={stageRef}
      aria-label={`${name}のアバター`}
      className={`hall-avatar-stage relative overflow-hidden ${
        immersive ? "h-full min-h-0 flex-1" : ""
      } ${motionClass}`}
      onPointerMove={onPointerMove}
      onPointerLeave={onPointerLeave}
    >
      <div className="hall-candle-glow pointer-events-none absolute inset-0" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_18%,rgba(232,196,140,0.16),transparent_58%)]" />
      {mode === "standing" ? (
        portraitVisible ? (
          <div
            className={`${frameClass} hall-motion-layer hall-portrait-blend`}
            style={
              motionOn
                ? {
                    transform: `translate3d(${parallax.x}px, ${parallax.y}px, 0)`,
                  }
                : undefined
            }
          >
            <div className="hall-breath absolute inset-0">
              {fadeFrom && fadeFrom !== src ? (
                <Image
                  src={fadeFrom}
                  alt=""
                  aria-hidden
                  fill
                  sizes="(max-width:640px) 92vw, 720px"
                  className={`hall-portrait hall-portrait--${tone} hall-portrait-fade-out object-cover object-top`}
                />
              ) : null}
              <Image
                key={`${specialistId}-${src}-${expressionSlot}`}
                src={src}
                alt={`${name}の立ち絵`}
                fill
                sizes="(max-width:640px) 92vw, 720px"
                className={`hall-portrait hall-portrait--${tone} hall-portrait-fade-in object-cover object-top`}
                priority
                onError={() =>
                  setPortraitIndex((i) =>
                    Math.min(i + 1, Math.max(candidates.length - 1, 0)),
                  )
                }
              />
              <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,transparent_52%,rgba(16,12,10,0.62)_100%)]" />
              <div
                className={`hall-speak-aura pointer-events-none absolute inset-x-[18%] bottom-[12%] h-16 ${
                  isSpeaking && motionOn ? "hall-speak-aura--on" : ""
                }`}
              />
            </div>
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
