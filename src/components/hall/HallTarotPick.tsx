"use client";

import { useMemo, useState } from "react";
import { HALL_ENTRY_TAROT_OPTIONS } from "@/lib/hall-entry";
import {
  drawHallTarotOrientation,
  hallTarotMeaningSummary,
  hallTarotOrientationLabel,
  resolveHallTarotPick,
} from "@/lib/hall-tarot-pick";
import { tarotArtSrc } from "@/lib/tarot-art";
import type { TarotCard } from "@/lib/tarot";

export type HallTarotPickValue = {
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

export default function HallTarotPick({
  value,
  onChange,
  cards = HALL_ENTRY_TAROT_OPTIONS,
}: HallTarotPickProps) {
  const [revealedIndex, setRevealedIndex] = useState<number | null>(() => {
    if (!value) return null;
    const idx = cards.findIndex((c) => c.number === value.tarotCardNumber);
    return idx >= 0 ? idx : null;
  });
  const [orientations, setOrientations] = useState<Record<number, boolean>>(
    () => (value ? { [value.tarotCardNumber]: value.tarotIsReversed } : {}),
  );

  const selectedCard = useMemo(() => {
    if (revealedIndex == null) return null;
    return cards[revealedIndex] ?? null;
  }, [cards, revealedIndex]);

  const selectedReversed =
    selectedCard != null
      ? (orientations[selectedCard.number] ?? false)
      : false;

  const onFlip = (index: number) => {
    const card = cards[index];
    if (!card) return;
    const existing = orientations[card.number];
    const isReversed =
      typeof existing === "boolean" ? existing : drawHallTarotOrientation();
    setOrientations((prev) => ({ ...prev, [card.number]: isReversed }));
    setRevealedIndex(index);
    const resolved = resolveHallTarotPick({
      cardNumber: card.number,
      isReversed,
    });
    if (resolved) {
      onChange({
        tarotCardNumber: resolved.cardNumber,
        tarotIsReversed: resolved.isReversed,
      });
    }
  };

  return (
    <div className="space-y-3">
      <p className="text-xs leading-relaxed text-[#d7c6aa]">
        裏向きのカードから 1 枚めくってください。正位置／逆位置も一緒に決まります。
      </p>
      <div
        className="flex flex-wrap items-center justify-center gap-3 py-2"
        role="group"
        aria-label="裏向きのタロットカード"
      >
        {cards.map((card, index) => {
          const revealed = revealedIndex === index;
          const isReversed = orientations[card.number] === true;
          const art = tarotArtSrc(card.number);
          return (
            <div key={card.number} className="tarot-card-slot">
              <button
                type="button"
                className={`hall-btn tarot-card ${
                  revealed ? "tarot-card--revealed" : "tarot-card--hidden"
                }`}
                aria-label={
                  revealed
                    ? `${card.name}（${hallTarotOrientationLabel(isReversed)}）`
                    : `裏向きのカード ${index + 1}`
                }
                onClick={() => onFlip(index)}
              >
                <div className="tarot-card__back">
                  <div className="tarot-card__back-pattern">
                    <div className="tarot-card__pentagram" />
                    <div className="tarot-card__border-inner" />
                  </div>
                </div>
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
                  <div className="relative z-10 flex h-full flex-col items-center justify-between p-3">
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
      {selectedCard ? (
        <div className="hall-panel-veil space-y-1 border border-[#e8c48c]/35 px-3 py-3 text-sm">
          <p className="text-[#f7edd8]">
            {selectedCard.name} ／ {hallTarotOrientationLabel(selectedReversed)}
          </p>
          <p className="text-xs text-[#cbb89a]">
            モチーフ: {selectedCard.keywords.slice(0, 3).join("・")}
          </p>
          <p className="text-xs leading-relaxed text-[#e8dcc8]">
            {hallTarotMeaningSummary(selectedCard, selectedReversed)}
          </p>
        </div>
      ) : (
        <p className="text-[11px] text-[#b9a78a]">
          まだカードはめくられていません。
        </p>
      )}
    </div>
  );
}
