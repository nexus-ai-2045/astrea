import { randomUUID } from "node:crypto";
import { NextRequest } from "next/server";
import { scoreBigFive } from "@/lib/big-five";
import { createHallSession, getHallSession } from "@/lib/db";
import { buildPublicHallSession, parseBigFiveAnswersInput, parseBirthDateInput, parseBloodType, parseTopic } from "@/lib/hall-session";
import { isHallSpecialistId } from "@/lib/hall-specialists";
import { calculateSaju } from "@/lib/saju";
import { parseSessionId } from "@/lib/validation";

export const runtime = "nodejs";

function badRequest(error: string): Response {
  return Response.json({ error }, { status: 400 });
}

export async function GET(request: NextRequest) {
  const id = request.nextUrl.searchParams.get("id");
  const parsed = parseSessionId(id);
  if (!parsed.ok) return badRequest(parsed.error);

  const row = await getHallSession(parsed.value);
  if (!row) {
    return Response.json({ error: "session not found" }, { status: 404 });
  }

  return Response.json({
    session: buildPublicHallSession({
      id: row.id,
      birthDate: row.birthDate,
      bloodType: row.bloodType,
      topic: row.topic,
      activeSpecialist: row.activeSpecialist,
      sajuJson: row.sajuJson,
      bigFiveJson: row.bigFiveJson,
      messages: row.messages,
      summaries: row.summaries,
      integratedAdvice: row.integratedAdvice,
    }),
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

  const birthDate = parseBirthDateInput(payload.birthDate);
  if (!birthDate) return badRequest("birthDate must be YYYY-MM-DD");

  const bloodType = parseBloodType(payload.bloodType);
  if (bloodType === null) return badRequest("bloodType must be A|B|O|AB|unknown");

  const topic = parseTopic(payload.topic);
  if (!topic) return badRequest("topic must be a non-empty string (<=200)");

  const answers = parseBigFiveAnswersInput(payload.bigFiveAnswers);
  if (!answers) return badRequest("bigFiveAnswers must include all 10 question ids with 1..5");

  let activeSpecialist = "cold_reading";
  if (payload.activeSpecialist !== undefined) {
    if (!isHallSpecialistId(payload.activeSpecialist)) {
      return badRequest("activeSpecialist must be cold_reading|saju|big_five");
    }
    activeSpecialist = payload.activeSpecialist;
  }

  const saju = calculateSaju(birthDate);
  const bigFive = scoreBigFive(answers);
  const id = randomUUID();

  const row = await createHallSession({
    id,
    birthDate,
    bloodType: bloodType === "unknown" ? null : bloodType,
    topic,
    bigFiveJson: JSON.stringify(bigFive),
    sajuJson: JSON.stringify(saju),
    activeSpecialist,
  });

  return Response.json({
    session: buildPublicHallSession({
      id: row.id,
      birthDate: row.birthDate,
      bloodType: row.bloodType,
      topic: row.topic,
      activeSpecialist: row.activeSpecialist,
      sajuJson: row.sajuJson,
      bigFiveJson: row.bigFiveJson,
      messages: row.messages,
      summaries: row.summaries,
      integratedAdvice: row.integratedAdvice,
    }),
  });
}
