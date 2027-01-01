import type { HallSessionRecord } from "@/lib/db";
import { parseEntryJson } from "@/lib/hall-entry";
import { isHallSpecialistId } from "@/lib/hall-specialists";
import type { HallTarotDraw } from "@/lib/hall-tarot-draw";
import { MAJOR_ARCANA } from "@/lib/tarot";

/** v3 正本 5-D — 非 PII の再訪引き継ぎ */
export type RepeaterHandoffRecord = {
  specialistId: "sei" | "dou" | "michi" | "you" | "tesou";
  visitorNickname?: string;
  theme: string;
  mainResultLabel: string;
  subResultLabel?: string;
  takeaway: string;
  followUpHook: string;
  internalTraitsSummary?: string;
  anonymousThemeTag?: string;
  updatedAtIso: string;
};

export function buildRepeaterHandoffFromSession(
  row: HallSessionRecord,
): RepeaterHandoffRecord {
  const specialistId = isHallSpecialistId(row.activeSpecialist)
    ? row.activeSpecialist
    : "sei";
  const entry = parseEntryJson(row.entryJson);
  const theme = row.topic.trim().slice(0, 40) || "前回の相談";
  const mainResultLabel = formatMainResultLabel(specialistId, entry);
  const subResultLabel = entry.subDivination?.label?.slice(0, 80);
  const specialistSummary = row.summaries[specialistId]?.trim() ?? "";
  const takeaway =
    extractTakeaway(specialistSummary) ||
    "前回一緒に決めた小さな一手を、今も大切にしていこう。";
  const followUpHook =
    entry.resumeContext?.summary?.slice(0, 60) ||
    `前回の「${theme}」、その後どうなりましたか？`;

  return {
    specialistId,
    theme,
    mainResultLabel,
    subResultLabel,
    takeaway: takeaway.slice(0, 60),
    followUpHook: followUpHook.slice(0, 60),
    internalTraitsSummary: entry.resumeContext?.trendNotes?.slice(0, 120),
    updatedAtIso: new Date().toISOString(),
  };
}

function extractTakeaway(summary: string): string {
  if (!summary) return "";
  const m = summary.match(/(?:一手|持ち帰り|処方)[^。\n]{0,50}/);
  return m?.[0] ?? summary.slice(0, 60);
}

function formatMainResultLabel(
  specialistId: RepeaterHandoffRecord["specialistId"],
  entry: ReturnType<typeof parseEntryJson>,
): string {
  switch (specialistId) {
    case "you": {
      const draws = entry.tarotDraws;
      if (draws?.length === 3) {
        return draws
          .map((d: HallTarotDraw) => formatTarotSlot(d))
          .join(" / ");
      }
      return entry.tarotCardName ?? "タロット3枚";
    }
    case "tesou":
      return entry.palmInputMode === "photo"
        ? "手相（写真セッション）"
        : "手相（印象選択）";
    case "sei":
      return "西洋占星術（太陽星座中心）";
    case "dou":
      return "四柱推命（時柱未確定時は日柱まで）";
    case "michi":
      return "数秘術（誕生数）";
    default: {
      const _exhaustive: never = specialistId;
      return _exhaustive;
    }
  }
}

function formatTarotSlot(d: HallTarotDraw): string {
  const card = MAJOR_ARCANA.find((c) => c.number === d.cardNumber);
  const name = card?.name ?? d.cardName ?? `札${d.cardNumber}`;
  return `${name}(${d.isReversed ? "逆" : "正"})`;
}

export function formatRepeaterTalkBlockForPrompt(
  prev: RepeaterHandoffRecord,
): string {
  return [
    "## リピーター常連トーク（再訪時専用ルール）",
    "この相談者は、前回あなたのブースを訪れた常連です。初回挨拶や AI の再自己紹介は省き、前回の記憶を自然に活かして迎え入れてください。",
    "",
    "### 前回セッションの記録（システム提供・非PII）",
    `- 呼ばれたい名前: ${prev.visitorNickname ?? "未設定"}`,
    `- 前回の相談テーマ: ${prev.theme}`,
    `- 前回の占術結果: ${prev.mainResultLabel}${prev.subResultLabel ? ` × ${prev.subResultLabel}` : ""}`,
    `- 前回決めた持ち帰り: ${prev.takeaway}`,
    `- 次回声かけフック: ${prev.followUpHook}`,
    prev.internalTraitsSummary
      ? `- 内部性格傾向メモ（画面に出さない）: ${prev.internalTraitsSummary}`
      : "",
    "",
    "### 常連トークの絶対ルール",
    "1. 「透視で見えた」とは絶対に言わない。「前回の鑑定記録にある通り」「前に一緒に見た〇〇」と誠実に扱う。",
    "2. 開幕は「おかえり」の温度で迎え、前回のテーマと持ち帰りに短く触れて「その後どうなった？」と聞く。",
    "3. 「1. 前回の続きを見る」「2. 今日は別のテーマを見る」「3. まずは近況をそのまま話す」の逃げ道を添える。",
    "4. 前回の持ち帰りができていなくても責めない。動けなかったこと自体もサインとして肯定する。",
  ]
    .filter(Boolean)
    .join("\n");
}

export function parseRepeaterHandoffJson(
  raw: string | null | undefined,
): RepeaterHandoffRecord | null {
  if (!raw?.trim()) return null;
  try {
    const o = JSON.parse(raw) as RepeaterHandoffRecord;
    if (
      o.specialistId !== "sei" &&
      o.specialistId !== "dou" &&
      o.specialistId !== "michi" &&
      o.specialistId !== "you" &&
      o.specialistId !== "tesou"
    ) {
      return null;
    }
    if (typeof o.theme !== "string" || typeof o.takeaway !== "string") {
      return null;
    }
    return o;
  } catch {
    return null;
  }
}