"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { parseHallScript } from "@/lib/hall-script-parser";
import {
  renderAdvHighlightParts,
  splitAdvHighlightParts,
} from "@/lib/hall/hall-adv-highlight";
import {
  hallTypewriterDelayMs,
  shouldHallTypewriterAnimate,
} from "@/lib/hall/typewriter";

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
  const fullText = useMemo(() => {
    const segments = parseHallScript(content);
    if (!segments.length) return content;
    return segments.map((s) => s.text).join("");
  }, [content]);

  const [len, setLen] = useState(animate ? 0 : fullText.length);
  const [skipped, setSkipped] = useState(!animate);

  useEffect(() => {
    setLen(animate ? 0 : fullText.length);
    setSkipped(!animate);
  }, [content, animate, fullText.length]);

  useEffect(() => {
    if (!animate || skipped || len >= fullText.length) return;
    const char = fullText[len] ?? "";
    const delay = hallTypewriterDelayMs(char);
    const t = window.setTimeout(() => setLen((n) => n + 1), delay);
    return () => window.clearTimeout(t);
  }, [animate, skipped, len, fullText]);

  const skip = useCallback(() => {
    setSkipped(true);
    setLen(fullText.length);
    onSkip?.();
  }, [fullText.length, onSkip]);

  const segments = parseHallScript(content);
  if (segments.length === 0) {
    const slice = fullText.slice(0, len);
    return (
      <InteractiveLine onSkip={animate && !skipped ? skip : undefined}>
        {renderAdvHighlightParts(splitAdvHighlightParts(slice))}
        {animate && !skipped && len < fullText.length ? (
          <span className="hall-typewriter-caret" aria-hidden="true" />
        ) : null}
      </InteractiveLine>
    );
  }

  let budget = len;
  return (
    <article
      className="hall-adv-line space-y-1.5"
      onClick={animate && !skipped ? skip : undefined}
      onKeyDown={(e) => {
        if (animate && !skipped && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          skip();
        }
      }}
      role={animate && !skipped ? "button" : undefined}
      tabIndex={animate && !skipped ? 0 : undefined}
    >
      {segments.map((segment, index) => {
        const take = Math.min(segment.text.length, budget);
        budget -= take;
        const visible = segment.text.slice(0, take);
        const body = renderAdvHighlightParts(splitAdvHighlightParts(visible));
        if (segment.kind === "narration") {
          return (
            <p key={`n-${index}`} className="hall-adv-narration">
              {body}
            </p>
          );
        }
        return (
          <p key={`d-${index}`} className="hall-adv-dialogue">
            {body}
          </p>
        );
      })}
      {animate && !skipped && len < fullText.length ? (
        <span className="hall-typewriter-caret" aria-hidden="true" />
      ) : null}
    </article>
  );
}

function InteractiveLine({
  children,
  onSkip,
}: {
  children: ReactNode;
  onSkip?: () => void;
}) {
  return (
    <p
      className="hall-adv-dialogue"
      onClick={onSkip}
      onKeyDown={(e) => {
        if (onSkip && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          onSkip();
        }
      }}
      role={onSkip ? "button" : undefined}
      tabIndex={onSkip ? 0 : undefined}
    >
      {children}
    </p>
  );
}

export function useTypewriterGate(options: {
  isLatestAssistant: boolean;
  effectsReduced: boolean;
  prefersReducedMotion: boolean;
}): boolean {
  return shouldHallTypewriterAnimate(options);
}