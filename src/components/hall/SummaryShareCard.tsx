"use client";

import Image from "next/image";
import { useState } from "react";
import {
  buildHallShareCard,
  type HallShareCardInput,
} from "@/lib/hall-share-card";
import { HALL_PORTRAIT_FALLBACK } from "@/lib/hall-portraits";

type SummaryShareCardProps = {
  input: HallShareCardInput;
};

export default function SummaryShareCard({ input }: SummaryShareCardProps) {
  const card = buildHallShareCard(input);
  const [copied, setCopied] = useState(false);
  const [broken, setBroken] = useState(false);

  const copyText = async () => {
    try {
      await navigator.clipboard.writeText(card.shareText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <section
      aria-label="SNSシェア向けサマリーカード"
      className="overflow-hidden border border-[#e8c48c]/35 bg-[#1f1915]/85"
    >
      <div className="grid gap-0 sm:grid-cols-[180px_1fr]">
        <div className="relative min-h-[220px] bg-[#15110f] sm:min-h-full">
          <Image
            src={broken ? HALL_PORTRAIT_FALLBACK : card.portraitSrc}
            alt={`${card.specialistLabel}の立ち絵`}
            fill
            sizes="180px"
            className={`hall-portrait hall-portrait--${card.specialistId} object-cover object-top`}
            onError={() => setBroken(true)}
          />
          <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,transparent_50%,rgba(18,12,10,0.7)_100%)]" />
        </div>

        <div className="space-y-4 p-5">
          <div className="space-y-1">
            <p className="text-[11px] tracking-[0.18em] text-[#cbb89a]">
              SHARE CARD
            </p>
            <h2 className="text-lg text-[#f3e6d0]">
              {card.specialistLabel}
            </h2>
            <p className="text-xs text-[#b9a78a]">テーマ: {card.topic}</p>
          </div>

          <blockquote className="border-l border-[#e8c48c]/50 pl-3 text-base leading-relaxed text-[#f7edd8]">
            {card.coreLine}
          </blockquote>

          <div className="space-y-2">
            <h3 className="text-sm text-[#e8c48c]">4キャラ見立て比較</h3>
            <ul className="space-y-2">
              {card.comparisons.map((c) => (
                <li key={c.id} className="text-xs leading-relaxed text-[#d7c6aa]">
                  <span className="text-[#f3e6d0]">{c.label}</span>
                  <span className="text-[#8f7d66]"> — </span>
                  {c.excerpt}
                </li>
              ))}
            </ul>
          </div>

          <button
            type="button"
            onClick={() => void copyText()}
            className="border border-[#e8c48c]/55 bg-[#e8c48c]/10 px-3 py-2 text-sm text-[#f3e6d0] transition-colors duration-300 hover:bg-[#e8c48c]/18"
          >
            {copied ? "コピーしました" : "テキストをコピー"}
          </button>
        </div>
      </div>
    </section>
  );
}
