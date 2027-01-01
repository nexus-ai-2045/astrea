"use client";

import { parseHallScript } from "@/lib/hall-script-parser";

type HallAdvMessageProps = {
  content: string;
  role: "assistant" | "user";
};

/**
 * ZETA 風 ADV テキスト: ト書きは控えめ、セリフはくっきり描き分ける。
 */
export default function HallAdvMessage({ content, role }: HallAdvMessageProps) {
  if (role === "user") {
    return (
      <div className="ml-auto max-w-[88%] bg-[#e8c48c]/15 px-3 py-2 text-sm leading-relaxed text-[#f7edd8]">
        {content}
      </div>
    );
  }

  const segments = parseHallScript(content);
  if (segments.length === 0) {
    return (
      <div className="mr-auto max-w-[94%] text-sm leading-relaxed text-[#efe4d2]">
        {content}
      </div>
    );
  }

  return (
    <div className="hall-adv-line mr-auto max-w-[94%] space-y-1.5">
      {segments.map((segment, index) =>
        segment.kind === "narration" ? (
          <p
            key={`n-${index}`}
            className="hall-adv-narration text-[0.78rem] italic leading-relaxed text-[#9f8d74]/90 sm:text-[0.82rem]"
          >
            {segment.text}
          </p>
        ) : (
          <p
            key={`d-${index}`}
            className="hall-adv-dialogue text-[0.95rem] leading-relaxed text-[#f8f1e4] sm:text-base"
          >
            {segment.text}
          </p>
        ),
      )}
    </div>
  );
}
