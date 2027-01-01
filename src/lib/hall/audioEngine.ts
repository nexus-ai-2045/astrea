import {
  HALL_AMBIENCE_VOLUME,
  HALL_DEFAULT_BGM_VOLUME,
  HALL_SFX,
  HALL_SFX_VOLUME,
  hallEffectiveBgmVolume,
  type HallSfxKey,
} from "./hall-audio-constants";

const CROSSFADE_MS = 2200;

function canUseDomAudio(): boolean {
  return typeof window !== "undefined" && typeof Audio !== "undefined";
}

function safePlay(audio: HTMLAudioElement): void {
  const p = audio.play();
  if (p && typeof p.catch === "function") {
    p.catch(() => {
      /* autopolicy / missing file — silent */
    });
  }
}

export class HallAudioEngine {
  private unlocked = false;
  private muted = false;
  private ducking = false;
  private bgmPrimary: HTMLAudioElement | null = null;
  private bgmSecondary: HTMLAudioElement | null = null;
  private activeBgm: "primary" | "secondary" = "primary";
  private currentBgmSrc: string | null = null;
  private fadeTimer: ReturnType<typeof setInterval> | null = null;
  private ambience: HTMLAudioElement | null = null;
  private ambienceStarted = false;

  unlock(): void {
    if (!canUseDomAudio()) return;
    this.unlocked = true;
  }

  isUnlocked(): boolean {
    return this.unlocked;
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    this.applyBgmVolume();
    if (this.ambience) {
      this.ambience.volume = muted ? 0 : HALL_AMBIENCE_VOLUME;
    }
  }

  setDucking(ducking: boolean): void {
    this.ducking = ducking;
    this.applyBgmVolume();
  }

  private applyBgmVolume(): void {
    const vol = hallEffectiveBgmVolume({
      muted: this.muted,
      ducking: this.ducking,
      baseVolume: HALL_DEFAULT_BGM_VOLUME,
    });
    if (this.bgmPrimary) this.bgmPrimary.volume = vol;
    if (this.bgmSecondary) this.bgmSecondary.volume = vol;
  }

  private ensureBgmPair(): void {
    if (!canUseDomAudio() || !this.unlocked) return;
    if (!this.bgmPrimary) {
      this.bgmPrimary = new Audio();
      this.bgmPrimary.loop = true;
    }
    if (!this.bgmSecondary) {
      this.bgmSecondary = new Audio();
      this.bgmSecondary.loop = true;
    }
    this.applyBgmVolume();
  }

  crossfadeTo(src: string, durationMs = CROSSFADE_MS): void {
    if (!canUseDomAudio() || !this.unlocked) return;
    if (this.currentBgmSrc === src) return;
    this.ensureBgmPair();
    const target = hallEffectiveBgmVolume({
      muted: this.muted,
      ducking: this.ducking,
      baseVolume: HALL_DEFAULT_BGM_VOLUME,
    });
    const primary = this.bgmPrimary!;
    if (!this.currentBgmSrc) {
      this.currentBgmSrc = src;
      primary.src = src;
      primary.volume = target;
      primary.currentTime = 0;
      safePlay(primary);
      this.activeBgm = "primary";
      return;
    }
    const from =
      this.activeBgm === "primary" ? this.bgmPrimary! : this.bgmSecondary!;
    const to =
      this.activeBgm === "primary" ? this.bgmSecondary! : this.bgmPrimary!;
    this.currentBgmSrc = src;
    to.src = src;
    to.currentTime = 0;
    to.volume = 0;
    safePlay(to);
    if (this.fadeTimer) clearInterval(this.fadeTimer);
    const steps = Math.max(8, Math.floor(durationMs / 40));
    let step = 0;
    const fromStart = from.volume;
    this.fadeTimer = setInterval(() => {
      step += 1;
      const t = Math.min(1, step / steps);
      to.volume = target * t;
      from.volume = fromStart * (1 - t);
      if (t >= 1) {
        if (this.fadeTimer) clearInterval(this.fadeTimer);
        this.fadeTimer = null;
        from.pause();
        from.volume = 0;
        this.activeBgm =
          this.activeBgm === "primary" ? "secondary" : "primary";
      }
    }, durationMs / steps);
  }

  playSfx(path: string, volume = HALL_SFX_VOLUME): void {
    if (!canUseDomAudio() || !this.unlocked || this.muted) return;
    try {
      const clip = new Audio(path);
      clip.volume = volume;
      safePlay(clip);
    } catch {
      /* ignore */
    }
  }

  playSfxKey(key: HallSfxKey, volume = HALL_SFX_VOLUME): void {
    this.playSfx(HALL_SFX[key], volume);
  }

  startNightAmbience(): void {
    if (!canUseDomAudio() || !this.unlocked || this.ambienceStarted) return;
    this.ambienceStarted = true;
    try {
      this.ambience = new Audio(HALL_SFX.nightAmbience);
      this.ambience.loop = true;
      this.ambience.volume = this.muted ? 0 : HALL_AMBIENCE_VOLUME;
      safePlay(this.ambience);
    } catch {
      this.ambienceStarted = false;
    }
  }

  stopAll(): void {
    if (this.fadeTimer) clearInterval(this.fadeTimer);
    this.fadeTimer = null;
    this.bgmPrimary?.pause();
    this.bgmSecondary?.pause();
    this.ambience?.pause();
    this.currentBgmSrc = null;
  }
}

let singleton: HallAudioEngine | null = null;

export function getHallAudioEngine(): HallAudioEngine {
  if (!singleton) singleton = new HallAudioEngine();
  return singleton;
}

export function resetHallAudioEngineForTests(): void {
  singleton?.stopAll();
  singleton = null;
}