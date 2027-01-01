import { NextRequest } from "next/server";
import {
  getHallReturnVisit,
  getHallSession,
  insertHallReturnVisit,
} from "@/lib/db";
import { parseEntryJson } from "@/lib/hall-entry";
import { buildRepeaterHandoffFromSession } from "@/lib/hall/hall-repeater-handoff";
import { packHallResumeFromSession } from "@/lib/hall/hall-resume-pack";
import {
  decodeResumeLinkToken,
  encodeResumeLinkToken,
  HALL_RESUME_TTL_MS,
  mintResumeTokenId,
} from "@/lib/hall/hall-resume-token";
import { parseRepeaterHandoffJson } from "@/lib/hall/hall-repeater-handoff";
import { isHallSpecialistId } from "@/lib/hall-specialists";
import { parseSessionId } from "@/lib/validation";

export const runtime = "nodejs";

function badRequest(error: string): Response {
  return Response.json({ error }, { status: 400 });
}

export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get("token")?.trim();
  if (!token) return badRequest("token is required");
  const decoded = decodeResumeLinkToken(token);
  if (!decoded) {
    return Response.json({ error: "invalid or expired token" }, { status: 404 });
  }
  const row = await getHallReturnVisit(decoded.rid);
  if (!row) {
    return Response.json({ error: "visit record not found" }, { status: 404 });
  }
  const handoff = parseRepeaterHandoffJson(row.handoffJson) ?? undefined;
  return Response.json({
    specialistId: row.specialistId,
    summary: row.summaryText,
    trendNotes: row.trendNotes,
    handoff,
    hallSessionId: row.hallSessionId,
    resumeToken: token,
  });
}

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return badRequest("invalid JSON body");
  }
  const payload = (body ?? {}) as Record<string, unknown>;
  const parsedId = parseSessionId(payload.sessionId);
  if (!parsedId.ok) return badRequest(parsedId.error);

  const row = await getHallSession(parsedId.value);
  if (!row) {
    return Response.json({ error: "session not found" }, { status: 404 });
  }

  const specialistId = isHallSpecialistId(payload.specialistId)
    ? payload.specialistId
    : isHallSpecialistId(row.activeSpecialist)
      ? row.activeSpecialist
      : "sei";

  const packed = packHallResumeFromSession(row);
  const handoff = buildRepeaterHandoffFromSession(row);
  const rid = mintResumeTokenId();
  const exp = Date.now() + HALL_RESUME_TTL_MS;
  const expiresAt = new Date(exp).toISOString();

  await insertHallReturnVisit({
    tokenId: rid,
    hallSessionId: row.id,
    specialistId,
    summaryText: packed.summary,
    trendNotes: packed.trendNotes,
    handoffJson: JSON.stringify(handoff),
    expiresAt,
  });

  const linkToken = encodeResumeLinkToken({
    rid,
    specialistId,
    exp,
  });

  const origin =
    request.headers.get("x-forwarded-host") ??
    request.headers.get("host") ??
    "localhost:3000";
  const proto = request.headers.get("x-forwarded-proto") ?? "http";
  const resumeUrl = `${proto}://${origin}/hall?resume=${encodeURIComponent(linkToken)}`;

  const entry = parseEntryJson(row.entryJson);
  return Response.json({
    resumeUrl,
    resumeToken: linkToken,
    specialistId,
    summary: packed.summary,
    extensionSets: entry.extensionSets,
  });
}