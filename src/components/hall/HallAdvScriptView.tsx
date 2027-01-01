"use client";

import type { ReactNode } from "react";
import {
  flattenHallScriptText,
  parseHallScript,
  type HallScriptSegment,
} from "@/lib/hall-script-parser";
import {
  renderAdvHighlightParts,
  splitAdvHighlightParts,
} from "@/lib/hall/hall-adv-highlight";

type HallAdvScriptViewProps = {
  content: string;
  /** 未指定なら全文。タイプライター時は表示済み文字数 */
  visibleCharCount?: number;
  ariaHiddenGhost?: boolean;
  className?: string;
};

export default function HallAdvScriptView({
  content,
  visibleCharCount,
  ariaHiddenGhost = false,
  className = "",
}: HallAdvScriptViewProps) {
  const segments = parseHallScript(content);

  if (segments.length === 0) {
    const limit = visibleCharCount ?? content.length;
    const slice = content.slice(0, limit);
    return (
      <p
        className={`hall-adv-dialogue ${className} ${ariaHiddenGhost ? "hall-adv-ghost" : ""}`}
        aria-hidden={ariaHiddenGhost || undefined}
      >
        {renderDialogue(slice)}
      </p>
    );
  }

  const budget =
    ariaHiddenGhost || visibleCharCount === undefined
      ? Number.POSITIVE_INFINITY
      : visibleCharCount;

  return (
    <div
      className={`hall-adv-line space-y-1.5 ${className} ${ariaHiddenGhost ? "hall-adv-ghost" : ""}`}
      aria-hidden={ariaHiddenGhost || undefined}
    >
      {renderSegmentsWithBudget(segments, budget)}
    </div>
  );
}

function renderSegmentsWithBudget(
  segments: HallScriptSegment[],
  budget: number,
): ReactNode[] {
  let remaining = budget;
  const nodes: ReactNode[] = [];

  for (let index = 0; index < segments.length; index += 1) {
    const segment = segments[index]!;
    if (remaining <= 0) break;
    const take =
      budget === Number.POSITIVE_INFINITY
        ? segment.text.length
        : Math.min(segment.text.length, remaining);
    remaining -= take;
    const visible = segment.text.slice(0, take);
    nodes.push(
      <SegmentBlock
        key={`${segment.kind}-${index}`}
        kind={segment.kind}
        text={visible}
      />,
    );
  }
  return nodes;
}

function SegmentBlock({
  kind,
  text,
}: {
  kind: "narration" | "dialogue";
  text: string;
}) {
  if (!text) return null;
  if (kind === "narration") {
    return <p className="hall-adv-narration">{text}</p>;
  }
  return <p className="hall-adv-dialogue">{renderDialogue(text)}</p>;
}

function renderDialogue(text: string): ReactNode {
  return renderAdvHighlightParts(splitAdvHighlightParts(text));
}

export function hallScriptTypewriterLength(content: string): number {
  const segments = parseHallScript(content);
  if (!segments.length) return content.length;
  return flattenHallScriptText(segments).length;
}