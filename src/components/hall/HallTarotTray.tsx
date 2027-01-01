"use client";

import {
  HALL_TAROT_SLOT_LABELS,
  defaultHighlightSlotForTurn,
  detectMentionedTarotCardNumbers,
  type HallTarotDraw,
} from "@/lib/hall-tarot-draw";
import { hallTarotOrientationLabel } from "@/lib/hall-tarot-pick";
import { tarotArtSrc } from "@/lib/tarot-art";

type HallTarotTrayProps = {
  draws: readonly HallTarotDraw[];
  turnCount: number;
  latestAssistantText?: string;
};

export default function HallTarotTray({
  draws,
  turnCount,
  latestAssistantText = "",
}: HallTarotTrayProps) {
  if (!draws.length) return null;

  const mentioned = detectMentionedTarotCardNumbers(
    latestAssistantText,
    draws,
  );
  const defaultSlot = defaultHighlightSlotForTurn(Math.max(1, turnCount));

  return (
    <div
      className="hall-tarot-tray-live"
      aria-label="鑑定中の卓上タロット"
    >
      {draws.map((d) => {
        const art = tarotArtSrc(d.cardNumber);
        const byMention = mentioned.includes(d.cardNumber);
        const byPhase = defaultSlot === d.slot && mentioned.length === 0;
        const highlight = byMention || byPhase;
        return (
          <div
            key={d.slot}
            className={`hall-tarot-tray-card ${
              highlight ? "hall-tarot-tray-card--highlight" : ""
            }`}
          >
            <div
              className={`hall-tarot-tray-card__face ${
                d.isReversed ? "rotate-180" : ""
              }`}
            >
              {art ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={art} alt="" className="hall-tarot-tray-card__art" />
              ) : (
                <div className="hall-tarot-tray-card__placeholder">
                  <span>{d.cardName}</span>
                </div>
              )}
            </div>
            <p className="hall-tarot-tray-card__label">
              {HALL_TAROT_SLOT_LABELS[d.slot]}
            </p>
            <p className="hall-tarot-tray-card__name">
              {d.cardName}
              <span className="block text-[9px] opacity-80">
                {hallTarotOrientationLabel(d.isReversed)}
              </span>
            </p>
          </div>
        );
      })}
    </div>
  );
}
