// 館の応答テキストをト書き（narration）とセリフ（dialogue）へ分割する。
// 全角／半角カッコとアスタリスク囲みは情景描写、それ以外は発話として扱う。

export type HallScriptKind = "narration" | "dialogue";

export type HallScriptSegment = {
  kind: HallScriptKind;
  text: string;
};

/** （…） / (…) / *…* をト書き区間として走査する */
const NARRATION_SCAN_RE = /（[^）]*）|\([^)]*\)|\*[^*]+\*/g;

/**
 * 占い師応答をト書き／セリフの並びへ分割する。
 * 空の区間は捨て、隣接する同種セグメントは結合する。
 */
export function parseHallScript(text: string): HallScriptSegment[] {
  const source = text ?? "";
  if (!source.trim()) return [];

  const segments: HallScriptSegment[] = [];
  let cursor = 0;

  for (const match of source.matchAll(NARRATION_SCAN_RE)) {
    const index = match.index ?? 0;
    if (index > cursor) {
      pushSegment(segments, "dialogue", source.slice(cursor, index));
    }
    const raw = match[0];
    pushSegment(segments, "narration", stripNarrationMarkers(raw));
    cursor = index + raw.length;
  }

  if (cursor < source.length) {
    pushSegment(segments, "dialogue", source.slice(cursor));
  }

  return segments;
}

function stripNarrationMarkers(raw: string): string {
  if (
    (raw.startsWith("（") && raw.endsWith("）")) ||
    (raw.startsWith("(") && raw.endsWith(")"))
  ) {
    return raw.slice(1, -1).trim();
  }
  if (raw.startsWith("*") && raw.endsWith("*") && raw.length >= 2) {
    return raw.slice(1, -1).trim();
  }
  return raw.trim();
}

function pushSegment(
  segments: HallScriptSegment[],
  kind: HallScriptKind,
  text: string,
): void {
  const normalized = text.replace(/\s+/g, " ").trim();
  if (!normalized) return;
  const last = segments[segments.length - 1];
  if (last && last.kind === kind) {
    last.text = `${last.text} ${normalized}`.trim();
    return;
  }
  segments.push({ kind, text: normalized });
}
