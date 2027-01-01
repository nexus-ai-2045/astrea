// 館の応答をト書き（narration）とセリフ（dialogue）へ分割する。
// Zeta 風: 半角 *…* のみをト書きとする（セリフ中のカッコが地の文に化ける事故を防ぐ）。

export type HallScriptKind = "narration" | "dialogue";

export type HallScriptSegment = {
  kind: HallScriptKind;
  text: string;
};

/** *…* のみ（**強調**や閉じ忘れはト書きにしない） */
const NARRATION_SCAN_RE = /(?<!\*)\*([^*]+)\*(?!\*)/g;

/**
 * 占い師応答をト書き／セリフの並びへ分割する。
 * 空の区間は捨て、隣接する同種セグメントは結合する。
 * 改行は表示用に空白へ正規化する（並び順で制御する前提）。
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
    const inner = (match[1] ?? "").trim();
    pushSegment(segments, "narration", inner);
    cursor = index + match[0].length;
  }

  if (cursor < source.length) {
    pushSegment(segments, "dialogue", source.slice(cursor));
  }

  return segments;
}

function pushSegment(
  segments: HallScriptSegment[],
  kind: HallScriptKind,
  text: string,
): void {
  const normalized = text.replace(/\s+/g, " ").trim();
  if (!normalized) return;
  segments.push({ kind, text: normalized });
}

/** タイプライター用: セグメントを順に連結した文字列（所作とセリフの境界は維持） */
export function flattenHallScriptText(segments: HallScriptSegment[]): string {
  return segments.map((s) => s.text).join("");
}

/** 画面／TTS 前の簡易点検（* が偶数か） */
export function hallScriptAsteriskBalanced(text: string): boolean {
  const count = (text.match(/\*/g) ?? []).length;
  return count % 2 === 0;
}
