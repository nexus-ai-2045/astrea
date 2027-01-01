import {
  HALL_SPECIALISTS,
  isHallSpecialistId,
  type HallSpecialistId,
} from "./hall-specialists";

export const HALL_PORTRAIT_FALLBACK = "/images/astrea-full.webp";

/**
 * 手｜手相見の本立ち絵差し替え先（アート生成後に置けば即切替）:
 *   public/images/portraits/palm-reader.jpg
 * 未配置時は次のフォールバックへ落ちる。
 */
export const HALL_TESOU_PORTRAIT_PRIMARY =
  "/images/portraits/palm-reader.jpg";
export const HALL_TESOU_PORTRAIT_FALLBACK = "/images/hall/tesou.svg";

const PORTRAIT_BY_ID: Record<HallSpecialistId, string> = {
  sei: "/images/portraits/astrea-v4.jpg",
  dou: "/images/portraits/shinjuku-haha.jpg",
  michi: "/images/hall/mentor-sage.jpg",
  you: "/images/hall/you.webp",
  tesou: HALL_TESOU_PORTRAIT_PRIMARY,
};

export type HallPortraitTone =
  | "sei"
  | "dou"
  | "michi"
  | "you"
  | "tesou";

export function getHallPortraitSrc(
  specialistId: HallSpecialistId | string | null | undefined,
): string {
  if (!isHallSpecialistId(specialistId)) return HALL_PORTRAIT_FALLBACK;
  return PORTRAIT_BY_ID[specialistId];
}

/** 立ち絵候補（先頭から試し、onError で次へ） */
export function getHallPortraitSrcCandidates(
  specialistId: HallSpecialistId | string | null | undefined,
): string[] {
  if (!isHallSpecialistId(specialistId)) return [HALL_PORTRAIT_FALLBACK];
  if (specialistId === "tesou") {
    return [
      HALL_TESOU_PORTRAIT_PRIMARY,
      HALL_TESOU_PORTRAIT_FALLBACK,
      HALL_PORTRAIT_FALLBACK,
    ];
  }
  return [PORTRAIT_BY_ID[specialistId], HALL_PORTRAIT_FALLBACK];
}

export function getHallPortraitTone(
  specialistId: HallSpecialistId | string | null | undefined,
): HallPortraitTone {
  if (!isHallSpecialistId(specialistId)) return "sei";
  return specialistId;
}

export function listHallPortraitEntries(): {
  id: HallSpecialistId;
  src: string;
  name: string;
  shortLabel: string;
  blurb: string;
}[] {
  return HALL_SPECIALISTS.map((s) => ({
    id: s.id,
    src: PORTRAIT_BY_ID[s.id],
    name: s.name,
    shortLabel: s.shortLabel,
    blurb: s.blurb,
  }));
}
