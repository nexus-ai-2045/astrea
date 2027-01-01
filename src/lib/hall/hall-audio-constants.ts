import type { HallSpecialistId } from "@/lib/hall-specialists";

export const HALL_BGM_CORRIDOR = "/audio/bgm/00-hall-corridor.mp3";

export const HALL_BGM_BY_SPECIALIST: Record<HallSpecialistId, string> = {
  sei: "/audio/bgm/01-astrea-starlight.mp3",
  dou: "/audio/bgm/02-shinjuku-mother.mp3",
  michi: "/audio/bgm/03-wizard-study.mp3",
  you: "/audio/bgm/04-midnight-tarot-palm.mp3",
  tesou: "/audio/bgm/04-midnight-tarot-palm.mp3",
};

export const HALL_SFX = {
  cardShuffle: "/audio/sfx/sfx-card-shuffle.mp3",
  cardFlip: "/audio/sfx/sfx-card-flip.mp3",
  curtainOpen: "/audio/sfx/sfx-curtain-open.mp3",
  crystalChime: "/audio/sfx/sfx-crystal-chime.mp3",
  nightAmbience: "/audio/sfx/sfx-night-ambience.mp3",
} as const;

export type HallSfxKey = keyof typeof HALL_SFX;

export const HALL_DEFAULT_BGM_VOLUME = 0.32;
export const HALL_DUCKING_BGM_RATIO = 0.3;
export const HALL_SFX_VOLUME = 0.22;
export const HALL_AMBIENCE_VOLUME = 0.1;

export function hallBgmTrackForSpecialist(
  specialistId: HallSpecialistId,
): string {
  return HALL_BGM_BY_SPECIALIST[specialistId];
}

export function hallEffectiveBgmVolume(options: {
  muted: boolean;
  ducking: boolean;
  baseVolume?: number;
}): number {
  if (options.muted) return 0;
  const base = options.baseVolume ?? HALL_DEFAULT_BGM_VOLUME;
  return options.ducking ? base * HALL_DUCKING_BGM_RATIO : base;
}