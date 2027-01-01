import { randomUUID } from "node:crypto";
import { NextRequest } from "next/server";
import {
  createHallSession,
  getHallReturnVisit,
  getHallSession,
} from "@/lib/db";
import {
  parseEntryJson,
  parseHallEntryPayload,
  scoresFromAnswers,
  type HallResumeContext,
} from "@/lib/hall-entry";
import { analyzePalmImageForSession } from "@/lib/hall/hall-palm-analyze";
import { parseRepeaterHandoffJson } from "@/lib/hall/hall-repeater-handoff";
import { isHallSpecialistId } from "@/lib/hall-specialists";
import { decodeResumeLinkToken } from "@/lib/hall/hall-resume-token";
import { buildPublicHallSession } from "@/lib/hall-session";
import { calculateSaju } from "@/lib/saju";
import { parseSessionId } from "@/lib/validation";

export const runtime = "nodejs";

function badRequest(error: string): Response {
  return Response.json({ error }, { status: 400 });
}

function toPublic(row: Awaited<ReturnType<typeof getHallSession>>) {
  if (!row) return null;
  return buildPublicHallSession({
    id: row.id,
    birthDate: row.birthDate,
    bloodType: row.bloodType,
    topic: row.topic,
    activeSpecialist: row.activeSpecialist,
    sajuJson: row.sajuJson,
    bigFiveJson: row.bigFiveJson,
    entryJson: row.entryJson,
    messages: row.messages,
    summaries: row.summaries,
    integratedAdvice: row.integratedAdvice,
  });
}

export async function GET(request: NextRequest) {
  const id = request.nextUrl.searchParams.get("id");
  const parsed = parseSessionId(id);
  if (!parsed.ok) return badRequest(parsed.error);

  const row = await getHallSession(parsed.value);
  if (!row) {
    return Response.json({ error: "session not found" }, { status: 404 });
  }

  return Response.json({ session: toPublic(row) });
}

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return badRequest("invalid JSON body");
  }
  const payload = (body ?? {}) as Record<string, unknown>;

  let resumeContext: HallResumeContext | null = null;
  let resumeVisit: Awaited<ReturnType<typeof getHallReturnVisit>> = null;
  const resumeToken =
    typeof payload.resumeFromToken === "string"
      ? payload.resumeFromToken.trim()
      : "";
  if (resumeToken) {
    const decoded = decodeResumeLinkToken(resumeToken);
    if (!decoded) return badRequest("invalid resumeFromToken");
    resumeVisit = await getHallReturnVisit(decoded.rid);
    if (!resumeVisit) return badRequest("resume visit not found or expired");
    resumeContext = {
      summary: resumeVisit.summaryText,
      trendNotes: resumeVisit.trendNotes,
      previousSessionId: resumeVisit.hallSessionId,
    };
    if (!payload.activeSpecialist) {
      payload.activeSpecialist = resumeVisit.specialistId;
    }
  }

  if (payload.resumeBootstrap === true && resumeVisit) {
    const prev = await getHallSession(resumeVisit.hallSessionId);
    if (prev) {
      const prevEntry = parseEntryJson(prev.entryJson);
      const handoff =
        parseRepeaterHandoffJson(resumeVisit.handoffJson) ??
        (resumeContext && isHallSpecialistId(resumeVisit.specialistId)
          ? {
              specialistId: resumeVisit.specialistId,
              theme: prev.topic.slice(0, 40),
              mainResultLabel: "前回の鑑定",
              takeaway: resumeContext.summary.slice(0, 60),
              followUpHook: resumeContext.summary.slice(0, 60),
              updatedAtIso: new Date().toISOString(),
            }
          : null);
      const extras = {
        ...prevEntry,
        resumeContext,
        repeaterHandoff: handoff,
        palmImageProvided: false,
        palmLineHints: null,
        palmInputMode: null,
        extensionSets: 0,
      };
      const id = randomUUID();
      const row = await createHallSession({
        id,
        birthDate: prev.birthDate,
        bloodType: prev.bloodType,
        topic: prev.topic,
        bigFiveJson: prev.bigFiveJson,
        sajuJson: prev.sajuJson,
        activeSpecialist: resumeVisit.specialistId,
        entryJson: JSON.stringify(extras),
      });
      return Response.json({ session: toPublic(row) });
    }
  }

  const parsed = parseHallEntryPayload(payload);
  if (!parsed.ok) return badRequest(parsed.error);

  const entry = parsed.value;
  let extras = { ...entry.extras, resumeContext };

  const palmB64 =
    typeof payload.palmImageBase64 === "string"
      ? payload.palmImageBase64.trim()
      : "";
  if (palmB64) {
    const hints = analyzePalmImageForSession({
      imageBase64: palmB64,
      palmFeatures: extras.palmFeatures,
    });
    if (hints) {
      extras = {
        ...extras,
        palmLineHints: hints,
        palmImageProvided: true,
      };
    }
  }

  const saju = calculateSaju(entry.birthDate);
  const bigFive = scoresFromAnswers(entry.bigFiveAnswers);
  const id = randomUUID();

  const row = await createHallSession({
    id,
    birthDate: entry.birthDate,
    bloodType: entry.bloodType === "unknown" ? null : entry.bloodType,
    topic: entry.topic,
    bigFiveJson: JSON.stringify(bigFive),
    sajuJson: JSON.stringify(saju),
    activeSpecialist: entry.specialistId,
    entryJson: JSON.stringify(extras),
  });

  return Response.json({ session: toPublic(row) });
}