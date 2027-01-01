import { randomUUID } from "node:crypto";
import { NextRequest } from "next/server";
import { createHallSession, getHallSession } from "@/lib/db";
import {
  parseHallEntryPayload,
  scoresFromAnswers,
} from "@/lib/hall-entry";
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
  const parsed = parseHallEntryPayload(payload);
  if (!parsed.ok) return badRequest(parsed.error);

  const entry = parsed.value;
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
    entryJson: JSON.stringify(entry.extras),
  });

  return Response.json({ session: toPublic(row) });
}
