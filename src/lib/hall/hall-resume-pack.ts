import type { HallSessionRecord } from "@/lib/db";
import { parseEntryJson, type HallResumeContext } from "@/lib/hall-entry";
import { isHallSpecialistId } from "@/lib/hall-specialists";

/** 再訪用の安全な要約（生年月日など PII は含めない） */
export function packHallResumeFromSession(row: HallSessionRecord): {
  summary: string;
  trendNotes: string;
  specialistId: string;
} {
  const specialistId = isHallSpecialistId(row.activeSpecialist)
    ? row.activeSpecialist
    : "sei";
  const entry = parseEntryJson(row.entryJson);
  const specialistSummary = row.summaries[specialistId];
  const parts: string[] = [];
  if (row.topic.trim()) {
    parts.push(`相談テーマの要点: ${row.topic.trim().slice(0, 120)}`);
  }
  if (specialistSummary?.trim()) {
    parts.push(`前回の鑑定メモ: ${specialistSummary.trim().slice(0, 400)}`);
  }
  if (entry.subDivination?.summary) {
    parts.push(`サブ占術: ${entry.subDivination.summary.slice(0, 200)}`);
  }
  const summary =
    parts.join("\n").trim() ||
    "前回は短い鑑定でした。続きの気持ちを丁寧に聴く。";

  const trendNotes = [
    `担当占い師: ${specialistId}`,
    entry.extensionSets > 0
      ? `延長セット利用: ${entry.extensionSets}`
      : null,
  ]
    .filter(Boolean)
    .join(" / ");

  return { summary, trendNotes, specialistId };
}

export function formatResumeContextForPrompt(
  ctx: HallResumeContext | null,
): string {
  if (!ctx?.summary?.trim()) return "";
  return [
    "### 再訪の相談者（前回の続き）",
    ctx.summary.trim(),
    ctx.trendNotes.trim() ? `傾向メモ: ${ctx.trendNotes.trim()}` : "",
    "話し方: 前回のことを自然に覚えている。隠さず「前回〜だったけど、その後どう？」と続きを聴く。",
  ]
    .filter(Boolean)
    .join("\n");
}