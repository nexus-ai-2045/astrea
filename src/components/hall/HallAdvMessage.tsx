"use client";

import HallAdvScriptView from "@/components/hall/HallAdvScriptView";
import { parseHallScript } from "@/lib/hall-script-parser";

type HallAdvMessageProps = {
  content: string;
  role: "assistant" | "user";
};

export default function HallAdvMessage({ content, role }: HallAdvMessageProps) {
  if (role === "user") {
    return (
      <div className="ml-auto max-w-[88%] bg-[#e8c48c]/15 px-3 py-2 text-[15px] leading-[1.75] text-[#f7edd8]">
        {content}
      </div>
    );
  }

  const segments = parseHallScript(content);
  if (segments.length === 0) {
    return (
      <div className="mr-auto max-w-[94%] text-[15px] leading-[1.75] text-[#efe4d2]">
        {content}
      </div>
    );
  }

  return (
    <HallAdvScriptView content={content} className="mr-auto max-w-[94%]" />
  );
}