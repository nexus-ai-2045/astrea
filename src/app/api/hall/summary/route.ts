import { NextRequest } from "next/server";
import type { BigFiveScores } from "@/lib/big-five";
import { getHallSession, updateHallSession } from "@/lib/db";
import { parseEntryJson } from "@/lib/hall-entry";
import { runHallLlm } from "@/lib/hall-llm";
import { buildPublicHallSession } from "@/lib/hall-session";
import {
  buildHallSummarySystemPrompt,
  buildHallSummaryUserPrompt,
  isHallSpecialistId,
  type HallSpecialistId,
} from "@/lib/hall-specialists";
import type { SajuResult } from "@/lib/saju";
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
  const payload = (body ?? {}) as Record<string, unknown>;

  const idResult = parseSessionId(payload.sessionId);
  if (!idResult.ok) return badRequest(idResult.error);

  const row = await getHallSession(idResult.value);
  if (!row) {
    return Response.json({ error: "session not found" }, { status: 404 });
  }

  const saju = JSON.parse(row.sajuJson) as SajuResult;
  const bigFive = JSON.parse(row.bigFiveJson) as BigFiveScores;
  const entry = parseEntryJson(row.entryJson);
  const history = row.messages.map((m) => ({
    role: m.role,
    content: m.content,
    specialistId: isHallSpecialistId(m.specialistId)
      ? m.specialistId
      : undefined,
  }));

  const summaries: Partial<Record<HallSpecialistId, string>> = {};
  for (const [k, v] of Object.entries(row.summaries)) {
    if (isHallSpecialistId(k)) summaries[k] = v;
  }

  const specialistId: HallSpecialistId = isHallSpecialistId(row.activeSpecialist)
    ? row.activeSpecialist
    : "sei";

  const systemPrompt = buildHallSummarySystemPrompt(specialistId);
  const userPrompt = buildHallSummaryUserPrompt({
    specialistId,
    topic: row.topic,
    birthDate: row.birthDate,
    bloodType: row.bloodType,
    saju,
    bigFive,
    history,
    summaries,
    entry,
  });

  const llm = await runHallLlm({
    sessionId: row.id,
    turn: history.filter((m) => m.role === "user").length + 1,
    systemPrompt,
    userPrompt,
    specialistId,
    entry,
    bloodType: row.bloodType,
    dayPillarLabel: saju.dayPillar.label,
  });

  const updated = await updateHallSession(row.id, {
    integratedAdvice: llm.reply,
  });
  if (!updated) {
    return Response.json({ error: "failed to update session" }, { status: 500 });
  }

  return Response.json({
    integratedAdvice: llm.reply,
    llmRoute: llm.llmRoute,
    latencyMs: llm.latencyMs,
    usedPrompt: llm.usedPrompt,
    session: buildPublicHallSession({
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
    }),
  });
}
