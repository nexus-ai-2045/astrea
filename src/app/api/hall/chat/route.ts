import { NextRequest } from "next/server";
import { getHallSession, updateHallSession } from "@/lib/db";
import { parseEntryJson, type HallEntryExtras } from "@/lib/hall-entry";
import { buildHallSubDivination } from "@/lib/hall-sub-divination";
import { HALL_SESSION_MODES } from "@/lib/hall/sessionPhases";
import { runHallLlm } from "@/lib/hall-llm";
import { hallEffectiveTargetTurns } from "@/lib/hall/hall-extension-sets";
import {
  buildPublicHallSession,
  deriveSpecialistSummary,
} from "@/lib/hall-session";
import {
  buildHallSystemPrompt,
  buildHallUserPrompt,
  isHallSpecialistId,
  type HallSpecialistId,
} from "@/lib/hall-specialists";
import type { BigFiveScores } from "@/lib/big-five";
import type { SajuResult } from "@/lib/saju";
import { MAX_MESSAGE_CHARS, parseSessionId } from "@/lib/validation";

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
  const payload = (body ?? {}) as Record<string, unknown>;

  const idResult = parseSessionId(payload.sessionId);
  if (!idResult.ok) return badRequest(idResult.error);

  if (typeof payload.message !== "string" || !payload.message.trim()) {
    return badRequest("message is required");
  }
  if (payload.message.length > MAX_MESSAGE_CHARS) {
    return badRequest(`message must be ${MAX_MESSAGE_CHARS} characters or fewer`);
  }

  const row = await getHallSession(idResult.value);
  if (!row) {
    return Response.json({ error: "session not found" }, { status: 404 });
  }

  let specialistId: HallSpecialistId = isHallSpecialistId(row.activeSpecialist)
    ? row.activeSpecialist
    : "sei";
  if (payload.specialistId !== undefined) {
    if (!isHallSpecialistId(payload.specialistId)) {
      return badRequest("specialistId must be sei|dou|michi|you|tesou");
    }
    specialistId = payload.specialistId;
  }

  const overrideSystemPrompt =
    typeof payload.overrideSystemPrompt === "string"
      ? payload.overrideSystemPrompt
      : null;

  const saju = JSON.parse(row.sajuJson) as SajuResult;
  const bigFive = JSON.parse(row.bigFiveJson) as BigFiveScores;
  let entry = parseEntryJson(row.entryJson);
  const targetTurns = hallEffectiveTargetTurns(entry.extensionSets);

  const history = row.messages.map((m) => ({
    role: m.role,
    content: m.content,
    specialistId: isHallSpecialistId(m.specialistId)
      ? m.specialistId
      : undefined,
  }));

  const turn =
    history.filter((m) => m.role === "user" && m.specialistId === specialistId)
      .length + 1;

  const subTrigger =
    HALL_SESSION_MODES.standard.secondDivinationAfterUserTurn ?? 7;
  let entryPatch: HallEntryExtras | null = null;
  if (turn >= subTrigger && !entry.subDivination) {
    entry = {
      ...entry,
      subDivination: buildHallSubDivination({
        specialistId,
        birthDate: row.birthDate,
        sessionId: row.id,
        entry,
        saju,
      }),
    };
    entryPatch = entry;
  }

  const systemPrompt = buildHallSystemPrompt({
    specialistId,
    topic: row.topic,
    birthDate: row.birthDate,
    bloodType: row.bloodType,
    saju,
    bigFive,
    entry,
    turn,
    overrideSystemPrompt,
  });

  const userPrompt = buildHallUserPrompt({
    history,
    message: payload.message.trim(),
    specialistId,
    turn,
    targetTurns,
  });

  const llm = await runHallLlm({
    sessionId: row.id,
    turn,
    systemPrompt,
    userPrompt,
    specialistId,
    entry,
    bloodType: row.bloodType,
    dayPillarLabel: saju.dayPillar.label,
  });

  const now = new Date().toISOString();
  const messages = [
    ...row.messages,
    {
      role: "user" as const,
      content: payload.message.trim(),
      specialistId,
      createdAt: now,
    },
    {
      role: "assistant" as const,
      content: llm.reply,
      specialistId,
      createdAt: now,
    },
  ];

  const summaries = { ...row.summaries };
  const derived = deriveSpecialistSummary(messages, specialistId);
  if (derived) summaries[specialistId] = derived;

  const updated = await updateHallSession(row.id, {
    activeSpecialist: specialistId,
    messages,
    summaries,
    entryJson: entryPatch ? JSON.stringify(entryPatch) : undefined,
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
    reply: llm.reply,
    llmRoute: llm.llmRoute,
    latencyMs: llm.latencyMs,
    usedPrompt: llm.usedPrompt,
    targetTurns,
    session,
  });
}
