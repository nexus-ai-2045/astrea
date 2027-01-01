import {
  countTurnsBySpecialist,
  type HallPublicSession,
} from "@/lib/hall-session";
import { isHallSpecialistId, type HallSpecialistId } from "@/lib/hall-specialists";

export type HallUndoTurnResult = {
  messages: HallPublicSession["messages"];
  restoredUserText: string;
};

export function canUndoHallTurn(options: {
  session: HallPublicSession | null;
  specialistId: HallSpecialistId;
  busy: boolean;
}): boolean {
  if (!options.session || options.busy) return false;
  return computeUndoHallTurn(options.session.messages, options.specialistId) != null;
}

/** 直近のユーザー発話＋ AI 応答ペアを取り消す */
export function computeUndoHallTurn(
  messages: HallPublicSession["messages"],
  specialistId: HallSpecialistId,
): HallUndoTurnResult | null {
  if (!isHallSpecialistId(specialistId)) return null;

  let assistantIdx = -1;
  let userIdx = -1;
  for (let i = messages.length - 1; i >= 0; i -= 1) {
    const m = messages[i]!;
    if (m.specialistId && m.specialistId !== specialistId) continue;
    if (assistantIdx === -1 && m.role === "assistant") {
      assistantIdx = i;
      continue;
    }
    if (assistantIdx !== -1 && m.role === "user") {
      userIdx = i;
      break;
    }
  }
  if (userIdx < 0 || assistantIdx < 0 || userIdx > assistantIdx) return null;

  const restoredUserText = messages[userIdx]!.content;
  const nextMessages = messages.filter(
    (_, idx) => idx !== userIdx && idx !== assistantIdx,
  );

  return { messages: nextMessages, restoredUserText };
}

export function applyUndoToSession(
  session: HallPublicSession,
  specialistId: HallSpecialistId,
  undo: HallUndoTurnResult,
): HallPublicSession {
  return {
    ...session,
    messages: undo.messages,
    turnCountBySpecialist: countTurnsBySpecialist(undo.messages),
    activeSpecialist: specialistId,
  };
}