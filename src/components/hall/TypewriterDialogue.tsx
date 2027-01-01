"use client";

import { useCallback, useEffect, useState } from "react";
import HallAdvScriptView, {
  hallScriptTypewriterLength,
} from "@/components/hall/HallAdvScriptView";
import { hallTypewriterDelayMs, shouldHallTypewriterAnimate } from "@/lib/hall/typewriter";
import { flattenHallScriptText, parseHallScript } from "@/lib/hall-script-parser";

type TypewriterDialogueProps = {
  content: string;
  animate: boolean;
  onSkip?: () => void;
};

export default function TypewriterDialogue({
  content,
  animate,
  onSkip,
}: TypewriterDialogueProps) {
  const fullText = (() => {
    const segments = parseHallScript(content);
    return segments.length
      ? flattenHallScriptText(segments)
      : content;
  })();
  const fullLen = hallScriptTypewriterLength(content);

  const [len, setLen] = useState(animate ? 0 : fullLen);
  const [skipped, setSkipped] = useState(!animate);

  useEffect(() => {
    setLen(animate ? 0 : fullLen);
    setSkipped(!animate);
  }, [content, animate, fullLen]);

  useEffect(() => {
    if (!animate || skipped || len >= fullText.length) return;
    const char = fullText[len] ?? "";
    const delay = hallTypewriterDelayMs(char);
    const t = window.setTimeout(() => setLen((n) => n + 1), delay);
    return () => window.clearTimeout(t);
  }, [animate, skipped, len, fullText]);

  const skip = useCallback(() => {
    setSkipped(true);
    setLen(fullLen);
    onSkip?.();
  }, [fullLen, onSkip]);

  const interactive = animate && !skipped && len < fullText.length;

  return (
    <div className="hall-typewriter-wrap relative mr-auto max-w-[94%]">
      <HallAdvScriptView
        content={content}
        visibleCharCount={fullLen}
        ariaHiddenGhost
        className="pointer-events-none"
      />
      <div
        className="hall-typewriter-live absolute inset-0"
        onClick={interactive ? skip : undefined}
        onKeyDown={(e) => {
          if (interactive && (e.key === "Enter" || e.key === " ")) {
            e.preventDefault();
            skip();
          }
        }}
        role={interactive ? "button" : undefined}
        tabIndex={interactive ? 0 : undefined}
      >
        <HallAdvScriptView content={content} visibleCharCount={len} />
        {interactive ? (
          <span className="hall-typewriter-caret" aria-hidden="true" />
        ) : null}
      </div>
    </div>
  );
}

export function useTypewriterGate(options: {
  isLatestAssistant: boolean;
  effectsReduced: boolean;
  prefersReducedMotion: boolean;
}): boolean {
  return shouldHallTypewriterAnimate(options);
}