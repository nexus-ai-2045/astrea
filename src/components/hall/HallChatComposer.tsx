"use client";

import {
  useEffect,
  useRef,
  type FormEvent,
  type KeyboardEvent,
} from "react";

type HallChatComposerProps = {
  value: string;
  onChange: (value: string) => void;
  onSend: () => void;
  busy: boolean;
  listening: boolean;
  micSupported: boolean;
  onToggleMic: () => void;
  onUndo?: () => void;
  undoVisible: boolean;
  undoDisabled?: boolean;
};

const MAX_TEXTAREA_ROWS_PX = 72;

export default function HallChatComposer({
  value,
  onChange,
  onSend,
  busy,
  listening,
  micSupported,
  onToggleMic,
  onUndo,
  undoVisible,
  undoDisabled,
}: HallChatComposerProps) {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "0px";
    const next = Math.min(el.scrollHeight, MAX_TEXTAREA_ROWS_PX);
    el.style.height = `${Math.max(40, next)}px`;
  }, [value]);

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      if (!busy && value.trim()) onSend();
    }
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!busy && value.trim()) onSend();
  };

  return (
    <form
      className="hall-chat-composer mt-2 border-t border-[#d8c4a4]/15 pt-2"
      onSubmit={onSubmit}
    >
      {undoVisible && onUndo ? (
        <div className="flex justify-end">
          <button
            type="button"
            className="hall-undo-btn mb-1.5 text-[10px] tracking-wide text-[#b9a78a] underline-offset-2 hover:text-[#e8dcc8] hover:underline disabled:opacity-40"
            onClick={onUndo}
            disabled={undoDisabled || busy}
          >
            直前を取り消す
          </button>
        </div>
      ) : null}
      <div className="flex items-end gap-1.5">
        {micSupported ? (
          <button
            type="button"
            aria-label="音声入力"
            className={`hall-btn hall-chat-composer__icon border px-2 ${
              listening
                ? "border-[#e8c48c] bg-[#e8c48c]/20 text-[#f7edd8]"
                : "border-[#6f5b45] text-[#cbb89a]"
            }`}
            onClick={onToggleMic}
          >
            <span className="text-base leading-none" aria-hidden="true">
              {listening ? "◉" : "🎙"}
            </span>
          </button>
        ) : null}
        <textarea
          ref={textareaRef}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          rows={1}
          placeholder="いまの気持ちや相談"
          className="hall-chat-composer__input min-h-[40px] max-h-[72px] flex-1 resize-none border border-[#6f5b45] bg-[#120e0c]/85 px-2.5 py-2 text-[15px] leading-snug text-[#f7edd8]"
          onKeyDown={onKeyDown}
        />
        <button
          type="submit"
          disabled={busy || !value.trim()}
          className="hall-btn hall-chat-composer__send bg-[#e8c48c] px-3 text-xs text-[#1b1410]"
        >
          {busy ? "…" : "送る"}
        </button>
      </div>
    </form>
  );
}