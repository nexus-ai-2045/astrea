export const HALL_STORAGE_MUTE = "astrea-hall-audio-muted";
export const HALL_STORAGE_EFFECTS_REDUCED = "astrea-hall-effects-reduced";

export type HallExperiencePrefs = {
  audioMuted: boolean;
  effectsReduced: boolean;
};

export const DEFAULT_HALL_EXPERIENCE_PREFS: HallExperiencePrefs = {
  audioMuted: false,
  effectsReduced: false,
};

export function readHallExperiencePrefs(): HallExperiencePrefs {
  if (typeof window === "undefined") return DEFAULT_HALL_EXPERIENCE_PREFS;
  try {
    return {
      audioMuted: window.localStorage.getItem(HALL_STORAGE_MUTE) === "1",
      effectsReduced:
        window.localStorage.getItem(HALL_STORAGE_EFFECTS_REDUCED) === "1",
    };
  } catch {
    return DEFAULT_HALL_EXPERIENCE_PREFS;
  }
}

export function writeHallExperiencePrefs(partial: Partial<HallExperiencePrefs>): void {
  if (typeof window === "undefined") return;
  try {
    if (partial.audioMuted !== undefined) {
      window.localStorage.setItem(
        HALL_STORAGE_MUTE,
        partial.audioMuted ? "1" : "0",
      );
    }
    if (partial.effectsReduced !== undefined) {
      window.localStorage.setItem(
        HALL_STORAGE_EFFECTS_REDUCED,
        partial.effectsReduced ? "1" : "0",
      );
    }
  } catch {
    /* quota / private mode */
  }
}