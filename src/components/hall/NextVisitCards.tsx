"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import {
  getHallPortraitSrc,
  getHallPortraitTone,
  HALL_PORTRAIT_FALLBACK,
} from "@/lib/hall-portraits";
import {
  otherHallSpecialists,
  type HallSpecialistId,
} from "@/lib/hall-specialists";

type NextVisitCardsProps = {
  currentId: HallSpecialistId;
  hallHref: string;
};

export default function NextVisitCards({
  currentId,
  hallHref,
}: NextVisitCardsProps) {
  const others = otherHallSpecialists(currentId);
  const [broken, setBroken] = useState<Partial<Record<HallSpecialistId, boolean>>>(
    {},
  );

  return (
    <section aria-label="別の占い師への導線" className="space-y-3">
      <h2 className="text-lg text-[#f3e6d0]">次は、別の見方で聞いてみる？</h2>
      <p className="text-sm text-[#d7c6aa]">
        中身はまだ秘密。気になる占い師を選んで、また館の入口へ。
      </p>
      <div
        className={`grid gap-3 ${
          others.length >= 4 ? "sm:grid-cols-2 lg:grid-cols-4" : "sm:grid-cols-3"
        }`}
      >
        {others.map((s) => {
          const src = broken[s.id]
            ? HALL_PORTRAIT_FALLBACK
            : getHallPortraitSrc(s.id);
          const tone = getHallPortraitTone(s.id);
          return (
            <Link
              key={s.id}
              href={`${hallHref}${hallHref.includes("?") ? "&" : "?"}focus=${s.id}`}
              className="group overflow-hidden border border-[#6f5b45]/70 bg-[#1a1512]/50 transition-colors duration-300 hover:border-[#e8c48c]/60"
            >
              <div className="relative aspect-[3/4] overflow-hidden bg-[#15110f]">
                <Image
                  src={src}
                  alt={`${s.name}の立ち絵`}
                  fill
                  sizes="(max-width:640px) 45vw, 180px"
                  className={`hall-portrait hall-portrait--${tone} object-cover object-top`}
                  onError={() =>
                    setBroken((prev) =>
                      prev[s.id] ? prev : { ...prev, [s.id]: true },
                    )
                  }
                />
                <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,transparent_45%,rgba(18,12,10,0.82)_100%)]" />
              </div>
              <div className="space-y-2 px-3 py-3">
                <div className="text-sm font-medium text-[#f3e6d0]">
                  {s.shortLabel}
                </div>
                <p className="text-xs leading-relaxed text-[#e8c48c]">
                  {s.teaser}
                </p>
                <p className="text-[11px] text-[#b9a78a]">
                  別の占い師に聞いてみる →
                </p>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
