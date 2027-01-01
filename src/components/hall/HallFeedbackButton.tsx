"use client";

import { useMemo, useState } from "react";
import {
  formatHallFeedbackMemo,
  HALL_FEEDBACK_BUTTON_LABEL,
  HALL_FEEDBACK_COPIED_LABEL,
  HALL_FEEDBACK_COPY_LABEL,
  HALL_FEEDBACK_NOTE_PLACEHOLDER,
  HALL_FEEDBACK_PANEL_TITLE,
} from "@/lib/hall-feedback";

type HallFeedbackButtonProps = {
  specialistLabel: string;
  turnCount: number;
  pagePath: string;
};

export default function HallFeedbackButton({
  specialistLabel,
  turnCount,
  pagePath,
}: HallFeedbackButtonProps) {
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState("");
  const [copied, setCopied] = useState(false);

  const pageUrl = useMemo(() => {
    if (typeof window !== "undefined") {
      return window.location.href;
    }
    return pagePath;
  }, [pagePath, open]);

  const memo = formatHallFeedbackMemo({
    specialistLabel,
    turnCount,
    pageUrl,
    note,
  });

  const copyMemo = async () => {
    const text = formatHallFeedbackMemo({
      specialistLabel,
      turnCount,
      pageUrl:
        typeof window !== "undefined" ? window.location.href : pagePath,
      note,
    });
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="pointer-events-none fixed bottom-4 right-4 z-40 flex flex-col items-end gap-2 sm:bottom-6 sm:right-6">
      {open ? (
        <div className="pointer-events-auto w-[min(92vw,320px)] space-y-3 border border-[#d8c4a4]/40 bg-[#1a1512]/95 p-3 text-xs text-[#e8dcc8] shadow-[0_12px_40px_rgba(0,0,0,0.35)]">
          <div className="flex items-start justify-between gap-2">
            <h2 className="text-sm text-[#f3e6d0]">{HALL_FEEDBACK_PANEL_TITLE}</h2>
            <button
              type="button"
              className="text-[#b9a78a] underline"
              onClick={() => setOpen(false)}
            >
              閉じる
            </button>
          </div>
          <p className="leading-relaxed text-[#cbb89a]">
            キャラ・往復数・画面の場所は自動で添えます。外には送りません。
          </p>
          <pre className="max-h-28 overflow-auto whitespace-pre-wrap border border-[#6f5b45]/70 bg-[#120e0c] p-2 text-[11px] text-[#d7c6aa]">
            {memo}
          </pre>
          <label className="block space-y-1">
            <span className="text-[#d7c6aa]">気づき</span>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={3}
              placeholder={HALL_FEEDBACK_NOTE_PLACEHOLDER}
              className="w-full border border-[#6f5b45] bg-[#120e0c] px-2 py-1.5 text-xs text-[#f2e8d8]"
            />
          </label>
          <button
            type="button"
            onClick={() => void copyMemo()}
            className="w-full border border-[#e8c48c]/55 bg-[#e8c48c]/12 px-3 py-2 text-sm text-[#f3e6d0]"
          >
            {copied ? HALL_FEEDBACK_COPIED_LABEL : HALL_FEEDBACK_COPY_LABEL}
          </button>
        </div>
      ) : null}

      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="pointer-events-auto border border-[#d8c4a4]/45 bg-[#1f1915]/90 px-3 py-2 text-xs tracking-wide text-[#f3e6d0] shadow-[0_8px_24px_rgba(0,0,0,0.28)]"
      >
        {HALL_FEEDBACK_BUTTON_LABEL}
      </button>
    </div>
  );
}
