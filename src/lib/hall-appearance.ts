export type HallBrightness = "dim" | "normal" | "bright";
export type HallBgTone = "warm" | "cool" | "deep";
export type HallPortraitSize = "sm" | "md" | "lg";

export type HallAppearance = {
  brightness: HallBrightness;
  bgTone: HallBgTone;
  portraitSize: HallPortraitSize;
  portraitVisible: boolean;
};

export const DEFAULT_HALL_APPEARANCE: HallAppearance = {
  brightness: "normal",
  bgTone: "warm",
  portraitSize: "md",
  portraitVisible: true,
};

export const HALL_BRIGHTNESS_OPTIONS: {
  id: HallBrightness;
  label: string;
}[] = [
  { id: "dim", label: "暗め" },
  { id: "normal", label: "標準" },
  { id: "bright", label: "明るめ" },
];

export const HALL_BG_TONE_OPTIONS: { id: HallBgTone; label: string }[] = [
  { id: "warm", label: "暖色" },
  { id: "cool", label: "寒色" },
  { id: "deep", label: "深い夜" },
];

export const HALL_PORTRAIT_SIZE_OPTIONS: {
  id: HallPortraitSize;
  label: string;
}[] = [
  { id: "sm", label: "小" },
  { id: "md", label: "中" },
  { id: "lg", label: "大" },
];

export function hallShellClassName(
  appearance: HallAppearance,
  extraBgClass?: string | null,
): string {
  return [
    "hall-shell min-h-screen text-[#f2e8d8]",
    extraBgClass && extraBgClass.trim()
      ? extraBgClass
      : `hall-shell--bg-${appearance.bgTone}`,
  ].join(" ");
}

export function hallBrightnessClassName(appearance: HallAppearance): string {
  return `hall-shell-brightness hall-shell--brightness-${appearance.brightness}`;
}

export function hallPortraitFrameClassName(size: HallPortraitSize): string {
  switch (size) {
    case "sm":
      return "relative mx-auto h-[200px] w-full max-w-[200px] sm:h-[220px]";
    case "md":
      return "relative mx-auto h-[280px] w-full max-w-[280px] sm:h-[340px]";
    case "lg":
      return "relative mx-auto h-[360px] w-full max-w-[340px] sm:h-[440px]";
    default: {
      const _exhaustive: never = size;
      return _exhaustive;
    }
  }
}
