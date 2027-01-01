import { NextRequest } from "next/server";
import { getHallSession, updateHallSession } from "@/lib/db";
import {
  applyUndoToSession,
  computeUndoHallTurn,
} from "@/lib/hall/hall-undo-turn";
import {
  buildPublicHallSession,
  deriveSpecialistSummary,
} from "@/lib/hall-session";
import { isHallSpecialistId, type HallSpecialistId } from "@/lib/hall-specialists";
import { parseSessionId } from "@/lib/validation";

export const runtime = "nodejs";

function badRequest(error: string): Response {
  return Response.json({ error }, { status: 400 });
}

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return badRequest("invalid JSON body");
  }
  const payload = (body ?? {}) as {
    sessionId?: unknown;
    specialistId?: unknown;
  };

  const idResult = parseSessionId(payload.sessionId);
  if (!idResult.ok) return badRequest(idResult.error);

  if (!isHallSpecialistId(payload.specialistId)) {
    return badRequest("specialistId must be sei|dou|michi|you|tesou");
  }
  const specialistId: HallSpecialistId = payload.specialistId;

  const row = await getHallSession(idResult.value);
  if (!row) {
    return Response.json({ error: "session not found" }, { status: 404 });
  }

  const publicSession = buildPublicHallSession({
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

  const undo = computeUndoHallTurn(publicSession.messages, specialistId);
  if (!undo) {
    return badRequest("nothing to undo for this specialist");
  }

  const nextSession = applyUndoToSession(publicSession, specialistId, undo);
  const summaries = { ...row.summaries };
  const derived = deriveSpecialistSummary(undo.messages, specialistId);
  if (derived) summaries[specialistId] = derived;
  else delete summaries[specialistId];

  const updated = await updateHallSession(row.id, {
    messages: undo.messages.map((m) => ({
      role: m.role,
      content: m.content,
      specialistId: m.specialistId,
      createdAt: new Date().toISOString(),
    })),
    summaries,
    activeSpecialist: specialistId,
  });

  if (!updated) {
    return Response.json({ error: "failed to update session" }, { status: 500 });
  }

  const session = buildPublicHallSession({
    id: updated.id,
    birthDate: updated.birthDate,
    bloodType: updated.bloodType,
    topic: updated.topic,
    activeSpecialist: updated.activeSpecialist,
    sajuJson: updated.sajuJson,
    bigFiveJson: updated.bigFiveJson,
    entryJson: updated.entryJson,
    messages: updated.messages,
    summaries: updated.summaries,
    integratedAdvice: updated.integratedAdvice,
  });

  return Response.json({
    session,
    restoredUserText: undo.restoredUserText,
  });
}