import {
  flattenHallScriptText,
  parseHallScript,
} from "./hall-script-parser";

/** セリフのみ（*所作* は完全除外） */
export function extractDialogueForTts(raw: string): string {
  const segments = parseHallScript(raw ?? "");
  if (!segments.length) {
    return sanitizeDialogueLine(raw ?? "");
  }
  const dialogue = segments
    .filter((s) => s.kind === "dialogue")
    .map((s) => s.text)
    .join(" ");
  return sanitizeDialogueLine(dialogue);
}

function sanitizeDialogueLine(text: string): string {
  return text
    .replace(/[「」『』【】\[\]<>]/g, " ")
    .replace(/[*_~`#]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export type TtsBreakToken = { type: "text"; value: string } | { type: "break"; ms: number };

/** 句読点・「……」の間に Edge SSML break を差し込むためのトークン列 */
export function tokenizeJapaneseTtsProsody(spoken: string): TtsBreakToken[] {
  if (!spoken.trim()) return [];
  let normalized = spoken
    .replace(/……+/g, "、、")
    .replace(/\.{3,}/g, "、、");

  const tokens: TtsBreakToken[] = [];
  let buf = "";
  const flush = () => {
    const chunk = buf.trim();
    if (chunk) tokens.push({ type: "text", value: chunk });
    buf = "";
  };

  for (const char of normalized) {
    buf += char;
    if ("。？！".includes(char)) {
      flush();
      tokens.push({
        type: "break",
        ms: char === "？" || char === "！" ? 420 : 320,
      });
    } else if (char === "、" && buf.endsWith("、")) {
      flush();
      tokens.push({ type: "break", ms: 220 });
    }
  }
  flush();
  return tokens;
}

export function buildEdgeSpeakableSsml(
  spoken: string,
  options: { voiceName: string; rate: string; pitch: string },
): string {
  const escapedVoice = escapeXml(options.voiceName);
  const tokens = tokenizeJapaneseTtsProsody(spoken);
  const body = tokens
    .map((t) =>
      t.type === "break"
        ? `<break time="${t.ms}ms"/>`
        : escapeXml(t.value),
    )
    .join("");

  return (
    `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="ja-JP">` +
    `<voice name="${escapedVoice}">` +
    `<prosody rate="${escapeXml(options.rate)}" pitch="${escapeXml(options.pitch)}">` +
    body +
    `</prosody></voice></speak>`
  );
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** 旧 API 互換 */
export function dialoguePlainFromHallScript(raw: string): string {
  return extractDialogueForTts(raw);
}

export function spokenLengthForTypewriter(raw: string): number {
  return flattenHallScriptText(parseHallScript(raw)).length;
}