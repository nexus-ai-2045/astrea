import { NextRequest } from "next/server";
import { getHallSession, updateHallSession } from "@/lib/db";
import { parseEntryJson } from "@/lib/hall-entry";
import {
  canPurchaseExtensionSet,
  clampExtensionSets,
  hallEffectiveTargetTurns,
} from "@/lib/hall/hall-extension-sets";
import { buildPublicHallSession } from "@/lib/hall-session";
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
  const parsedId = parseSessionId(payload.sessionId);
  if (!parsedId.ok) return badRequest(parsedId.error);

  const row = await getHallSession(parsedId.value);
  if (!row) {
    return Response.json({ error: "session not found" }, { status: 404 });
  }

  const entry = parseEntryJson(row.entryJson);
  if (!canPurchaseExtensionSet(entry.extensionSets)) {
    return Response.json(
      { error: "extension set limit reached" },
      { status: 400 },
    );
  }

  const nextSets = clampExtensionSets(entry.extensionSets + 1);
  const nextEntry = { ...entry, extensionSets: nextSets };

  const updated = await updateHallSession(row.id, {
    entryJson: JSON.stringify(nextEntry),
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
    extensionSets: nextSets,
    targetTurns: hallEffectiveTargetTurns(nextSets),
    session,
  });
}