"use client";

import { useMemo, useRef, useState } from "react";
import { getHallAudioEngine } from "@/lib/hall/audioEngine";
import { HALL_ENTRY_TAROT_OPTIONS } from "@/lib/hall-entry";
import {
  drawHallTarotOrientation,
  hallTarotMeaningSummary,
  hallTarotOrientationLabel,
  resolveHallTarotPick,
} from "@/lib/hall-tarot-pick";
import {
  HALL_TAROT_SLOT_LABELS,
  HALL_TAROT_SLOTS,
  type HallTarotDraw,
  type HallTarotSlot,
} from "@/lib/hall-tarot-draw";
import { tarotArtSrc } from "@/lib/tarot-art";
import type { TarotCard } from "@/lib/tarot";

export type HallTarotPickValue = {
  tarotDraws: HallTarotDraw[];
  /** 先頭札の互換フィールド */
  tarotCardNumber: number;
  tarotIsReversed: boolean;
};

type HallTarotPickProps = {
  value: HallTarotPickValue | null;
  onChange: (next: HallTarotPickValue) => void;
  cards?: readonly TarotCard[];
};

const ROMAN: Record<number, string> = {
  0: "0",
  1: "I",
  6: "VI",
  17: "XVII",
  19: "XIX",
};

function TarotCardBackFace() {
  return (
    <div className="tarot-card__back">
      {/* 本命: public/images/tarot/card-back.png / 未配置時は下の SVG 幾何学裏面 */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/images/tarot/card-back.png"
        alt=""
        aria-hidden="true"
        className="tarot-card__back-image"
        onLoad={(e) => {
          const root = (e.currentTarget as HTMLImageElement).closest(
            ".tarot-card__back",
          );
          root?.classList.add("tarot-card__back--art");
        }}
        onError={(e) => {
          (e.currentTarget as HTMLImageElement).style.display = "none";
        }}
      />
      <div className="tarot-card__back-pattern" aria-hidden="true">
        <svg
          className="tarot-card__back-svg"
          viewBox="0 0 100 150"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <linearGradient id="hallGold" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#f0d9a0" />
              <stop offset="50%" stopColor="#c9a56d" />
              <stop offset="100%" stopColor="#8a6a3a" />
            </linearGradient>
            <pattern
              id="hallGeom"
              width="12"
              height="12"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M6 0 L12 6 L6 12 L0 6 Z"
                fill="none"
                stroke="rgba(232,196,140,0.22)"
                strokeWidth="0.6"
              />
            </pattern>
          </defs>
          <rect width="100" height="150" fill="#1a120c" />
          <rect width="100" height="150" fill="url(#hallGeom)" />
          <rect
            x="4"
            y="4"
            width="92"
            height="142"
            fill="none"
            stroke="url(#hallGold)"
            strokeWidth="2.2"
            rx="4"
          />
          <rect
            x="10"
            y="10"
            width="80"
            height="130"
            fill="none"
            stroke="rgba(232,196,140,0.35)"
            strokeWidth="0.8"
            rx="2"
          />
          <circle
            cx="50"
            cy="75"
            r="18"
            fill="none"
            stroke="url(#hallGold)"
            strokeWidth="1.2"
          />
          <path
            d="M50 58 L55 72 L70 72 L58 80 L62 94 L50 86 L38 94 L42 80 L30 72 L45 72 Z"
            fill="none"
            stroke="url(#hallGold)"
            strokeWidth="1"
          />
        </svg>
      </div>
    </div>
  );
}

export default function HallTarotPick({
  value,
  onChange,
  cards = HALL_ENTRY_TAROT_OPTIONS,
}: HallTarotPickProps) {
  const [draws, setDraws] = useState<HallTarotDraw[]>(() => value?.tarotDraws ?? []);
  const [orientations, setOrientations] = useState<Record<number, boolean>>(
    () => {
      const map: Record<number, boolean> = {};
      for (const d of value?.tarotDraws ?? []) {
        map[d.cardNumber] = d.isReversed;
      }
      return map;
    },
  );

  const nextSlot: HallTarotSlot | null =
    draws.length < HALL_TAROT_SLOTS.length
      ? HALL_TAROT_SLOTS[draws.length]!
      : null;

  const pickedNumbers = useMemo(
    () => new Set(draws.map((d) => d.cardNumber)),
    [draws],
  );
  const shuffleSfxPlayed = useRef(false);

  const onFlip = (index: number) => {
    if (!nextSlot) return;
    const card = cards[index];
    if (!card || pickedNumbers.has(card.number)) return;

    const existing = orientations[card.number];
    const isReversed =
      typeof existing === "boolean" ? existing : drawHallTarotOrientation();
    setOrientations((prev) => ({ ...prev, [card.number]: isReversed }));

    const resolved = resolveHallTarotPick({
      cardNumber: card.number,
      isReversed,
    });
    if (!resolved) return;

    const engine = getHallAudioEngine();
    if (!shuffleSfxPlayed.current) {
      engine.playSfxKey("cardShuffle");
      shuffleSfxPlayed.current = true;
    }
    engine.playSfxKey("cardFlip");

    const nextDraw: HallTarotDraw = {
      slot: nextSlot,
      cardNumber: resolved.cardNumber,
      cardName: resolved.cardName,
      isReversed: resolved.isReversed,
    };
    const nextDraws = [...draws, nextDraw];
    setDraws(nextDraws);
    if (nextDraws.length === 3) {
      onChange({
        tarotDraws: nextDraws,
        tarotCardNumber: nextDraws[0]!.cardNumber,
        tarotIsReversed: nextDraws[0]!.isReversed,
      });
    }
  };

  return (
    <div className="space-y-3">
      <p className="text-xs leading-relaxed text-[#d7c6aa]">
        裏向きのカードから 1 枚ずつ、計 3 枚めくってください（今の空気 → 引っかかり →
        抜ける鍵）。正位置／逆位置も一緒に決まります。
      </p>
      <p className="text-[11px] text-[#cbb89a]">
        {nextSlot
          ? `次: ${HALL_TAROT_SLOT_LABELS[nextSlot]}（${draws.length + 1}/3）`
          : "3 枚そろいました。卓上に残ります。"}
      </p>

      <div
        className="flex flex-wrap items-center justify-center gap-3 py-2"
        role="group"
        aria-label="裏向きのタロットカード"
      >
        {cards.map((card, index) => {
          const drawn = draws.find((d) => d.cardNumber === card.number);
          const revealed = Boolean(drawn);
          const isReversed = orientations[card.number] === true;
          const art = tarotArtSrc(card.number);
          const lockedOut = !revealed && !nextSlot;
          return (
            <div key={card.number} className="tarot-card-slot">
              <button
                type="button"
                disabled={revealed || lockedOut}
                className={`hall-btn tarot-card ${
                  revealed ? "tarot-card--revealed" : "tarot-card--hidden"
                } ${
                  drawn
                    ? `tarot-card--slot-${drawn.slot} tarot-card--tray`
                    : ""
                }`}
                aria-label={
                  revealed
                    ? `${HALL_TAROT_SLOT_LABELS[drawn!.slot]}: ${card.name}（${hallTarotOrientationLabel(isReversed)}）`
                    : `裏向きのカード ${index + 1}`
                }
                onClick={() => onFlip(index)}
              >
                <TarotCardBackFace />
                <div className="tarot-card__front">
                  {art ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={art}
                      alt=""
                      aria-hidden="true"
                      className={`tarot-card__art ${isReversed ? "rotate-180" : ""}`}
                    />
                  ) : null}
                  <div
                    className={`relative z-10 flex h-full flex-col items-center justify-between p-3 ${
                      isReversed ? "rotate-180" : ""
                    }`}
                  >
                    <span className="text-[10px] tracking-widest text-amber-200/60">
                      {ROMAN[card.number] ?? String(card.number)}
                    </span>
                    <div className="flex flex-col items-center gap-1">
                      <span className="text-sm font-medium text-[#f7edd8]">
                        {card.name}
                      </span>
                      <span
                        className={`text-[10px] ${
                          isReversed ? "text-pink-300/80" : "text-amber-200/80"
                        }`}
                      >
                        {hallTarotOrientationLabel(isReversed)}
                      </span>
                      {drawn ? (
                        <span className="text-[9px] text-[#e8c48c]/90">
                          {HALL_TAROT_SLOT_LABELS[drawn.slot]}
                        </span>
                      ) : null}
                    </div>
                    <div className="flex flex-wrap justify-center gap-1">
                      {card.keywords.slice(0, 2).map((kw) => (
                        <span
                          key={kw}
                          className="border border-[#e8c48c]/25 px-1.5 py-0.5 text-[8px] text-[#d7c6aa]"
                        >
                          {kw}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </button>
            </div>
          );
        })}
      </div>

      {draws.length > 0 ? (
        <div className="hall-tarot-tray space-y-2 border border-[#e8c48c]/30 px-3 py-3">
          <p className="text-[11px] tracking-[0.14em] text-[#cbb89a]">
            卓上の札
          </p>
          <ul className="space-y-2">
            {draws.map((d) => {
              const card = cards.find((c) => c.number === d.cardNumber);
              return (
                <li key={d.slot} className="text-xs text-[#e8dcc8]">
                  <span className="text-[#e8c48c]">
                    {HALL_TAROT_SLOT_LABELS[d.slot]}
                  </span>
                  {" — "}
                  {d.cardName} ／ {hallTarotOrientationLabel(d.isReversed)}
                  {card ? (
                    <span className="mt-0.5 block text-[11px] text-[#cbb89a]">
                      {hallTarotMeaningSummary(card, d.isReversed)}
                    </span>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </div>
      ) : (
        <p className="text-[11px] text-[#b9a78a]">
          まだカードはめくられていません。
        </p>
      )}
    </div>
  );
}
