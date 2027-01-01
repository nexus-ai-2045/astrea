"use client";

type HallExperienceControlsProps = {
  audioMuted: boolean;
  effectsReduced: boolean;
  onAudioMutedChange: (muted: boolean) => void;
  onEffectsReducedChange: (reduced: boolean) => void;
};

export default function HallExperienceControls({
  audioMuted,
  effectsReduced,
  onAudioMutedChange,
  onEffectsReducedChange,
}: HallExperienceControlsProps) {
  return (
    <div
      className="pointer-events-auto fixed right-3 top-3 z-[60] flex flex-wrap gap-2 sm:right-4 sm:top-4"
      role="toolbar"
      aria-label="館の表示と音"
    >
      <button
        type="button"
        className={`hall-btn border px-2.5 py-1 text-[10px] tracking-wide sm:text-[11px] ${
          audioMuted
            ? "border-[#6f5b45] text-[#cbb89a]"
            : "border-[#e8c48c]/40 bg-black/30 text-[#f7edd8]"
        }`}
        aria-pressed={audioMuted}
        onClick={() => onAudioMutedChange(!audioMuted)}
      >
        {audioMuted ? "音楽 OFF" : "音楽 ON"}
      </button>
      <button
        type="button"
        className={`hall-btn border px-2.5 py-1 text-[10px] tracking-wide sm:text-[11px] ${
          effectsReduced
            ? "border-[#e8c48c]/50 bg-[#e8c48c]/10 text-[#f7edd8]"
            : "border-[#6f5b45] bg-black/25 text-[#cbb89a]"
        }`}
        aria-pressed={effectsReduced}
        onClick={() => onEffectsReducedChange(!effectsReduced)}
      >
        {effectsReduced ? "演出控えめ ON" : "演出控えめ OFF"}
      </button>
    </div>
  );
}