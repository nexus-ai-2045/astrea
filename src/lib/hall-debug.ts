import {
  countTurnsBySpecialist,
  HALL_TARGET_TURNS,
  type HallPublicSession,
} from "./hall-session";
import type { HallSpecialistId } from "./hall-specialists";

export function clampDebugTurnJump(target: number): number {
  if (!Number.isFinite(target)) return 1;
  return Math.min(HALL_TARGET_TURNS, Math.max(1, Math.floor(target)));
}

/** デバッグ用: 担当キャラの往復数だけを 1〜5 に揃えたセッションを返す */
export function jumpHallSessionToTurn(
  session: HallPublicSession,
  specialistId: HallSpecialistId,
  targetTurns: number,
): HallPublicSession {
  const turns = clampDebugTurnJump(targetTurns);
  const others = session.messages.filter(
    (m) => m.specialistId && m.specialistId !== specialistId,
  );
  const synthetic: HallPublicSession["messages"] = [];
  for (let i = 1; i <= turns; i += 1) {
    synthetic.push({
      role: "user",
      content: `（デバッグ往復 ${i}）いまの気持ちを少し話します。`,
      specialistId,
    });
    synthetic.push({
      role: "assistant",
      content: `（デバッグ応答 ${i}）受け取りました。もう少し聞かせてください。`,
      specialistId,
    });
  }
  const messages = [...others, ...synthetic];
  return {
    ...session,
    activeSpecialist: specialistId,
    messages,
    turnCountBySpecialist: countTurnsBySpecialist(messages),
  };
}
