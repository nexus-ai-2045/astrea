"use client";

import type { HallQuickChoice } from "@/lib/hall/hall-quick-choices";

type Props = {
  choices: HallQuickChoice[];
  disabled?: boolean;
  onPick: (choice: HallQuickChoice) => void;
};

export function HallQuickReplyChips({ choices, disabled, onPick }: Props) {
  if (choices.length === 0) return null;
  return (
    <div
      className="hall-quick-chips flex flex-wrap gap-2 pb-2"
      role="group"
      aria-label="クイック返信"
    >
      {choices.map((c) => (
        <button
          key={c.id}
          type="button"
          disabled={disabled}
          onClick={() => onPick(c)}
          className="hall-quick-chip border border-[#6f5b45] px-3 py-1.5 text-[11px] text-[#e8dcc8] transition hover:border-[#e8c48c]/70 disabled:opacity-50 sm:text-xs"
        >
          {c.label}
        </button>
      ))}
    </div>
  );
}