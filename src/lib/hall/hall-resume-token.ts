import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import type { HallSpecialistId } from "@/lib/hall-specialists";

export type HallResumePayload = {
  /** 新規再訪用の参照 ID（DB の token 列と一致） */
  rid: string;
  specialistId: HallSpecialistId;
  exp: number;
};

function resumeSecret(): string {
  const s = process.env.HALL_RESUME_SECRET?.trim();
  if (s && s.length >= 16) return s;
  return "astrea-dev-resume-secret-not-for-production";
}

function sign(body: string): string {
  return createHmac("sha256", resumeSecret()).update(body).digest("base64url");
}

export function mintResumeTokenId(): string {
  return randomBytes(24).toString("base64url");
}

export function encodeResumeLinkToken(payload: HallResumePayload): string {
  const body = Buffer.from(JSON.stringify(payload), "utf8").toString(
    "base64url",
  );
  const sig = sign(body);
  return `${body}.${sig}`;
}

export function decodeResumeLinkToken(
  token: string,
): HallResumePayload | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [body, sig] = parts;
  if (!body || !sig) return null;
  const expected = sign(body);
  try {
    const a = Buffer.from(sig, "base64url");
    const b = Buffer.from(expected, "base64url");
    if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  } catch {
    return null;
  }
  try {
    const json = JSON.parse(
      Buffer.from(body, "base64url").toString("utf8"),
    ) as HallResumePayload;
    if (!json.rid || typeof json.rid !== "string") return null;
    if (typeof json.exp !== "number" || Date.now() > json.exp) return null;
    const sid = json.specialistId;
    if (
      sid !== "sei" &&
      sid !== "dou" &&
      sid !== "michi" &&
      sid !== "you" &&
      sid !== "tesou"
    ) {
      return null;
    }
    return json;
  } catch {
    return null;
  }
}

export const HALL_RESUME_TTL_MS = 1000 * 60 * 60 * 24 * 90;