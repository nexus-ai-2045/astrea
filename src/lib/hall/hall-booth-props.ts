import type { HallSpecialistId } from "@/lib/hall-specialists";

/** 卓上小道具（タロット除く 4 占術）。未対応キャラは null */
export const HALL_BOOTH_PROP_SRC: Partial<Record<HallSpecialistId, string>> =
  {
    sei: "/images/props/prop-astrology-chart.webp",
    dou: "/images/props/prop-shichu-meishiki.webp",
    michi: "/images/props/prop-wizard-runes.webp",
    tesou: "/images/props/prop-palmistry-kit.webp",
  };

export function hallBoothPropSrc(
  specialistId: HallSpecialistId,
): string | null {
  return HALL_BOOTH_PROP_SRC[specialistId] ?? null;
}