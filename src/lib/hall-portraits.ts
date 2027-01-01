import {
  HALL_SPECIALISTS,
  isHallSpecialistId,
  type HallSpecialistId,
} from "./hall-specialists";

export const HALL_PORTRAIT_FALLBACK = "/images/astrea-full.webp";

const PORTRAIT_BY_ID: Record<HallSpecialistId, string> = {
  sei: "/images/astrea-full.webp",
  dou: "/images/hall/dou.webp",
  michi: "/images/hall/mentor-sage.jpg",
  you: "/images/hall/you.webp",
  tesou: "/images/hall/tesou.svg",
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
