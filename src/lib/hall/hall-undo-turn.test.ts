import { describe, expect, it } from "vitest";
import {
  applyUndoToSession,
  canUndoHallTurn,
  computeUndoHallTurn,
} from "./hall-undo-turn";
import type { HallPublicSession } from "@/lib/hall-session";

function miniSession(
  messages: HallPublicSession["messages"],
): HallPublicSession {
  return {
    id: "s1",
    birthDate: "1990-01-01",
    bloodType: "A",
    topic: "仕事",
    activeSpecialist: "sei",
    saju: {} as HallPublicSession["saju"],
    bigFive: {} as HallPublicSession["bigFive"],
    entry: {
      birthTime: null,
      birthTimeUnknown: false,
      birthPlace: null,
      tarotCardNumber: null,
      tarotCardName: null,
      tarotIsReversed: null,
      tarotDraws: null,
      lightChoices: {},
      palmFeatures: {},
      subDivination: null,
      palmLineHints: null,
      palmImageProvided: false,
      extensionSets: 0,
      resumeContext: null,
      palmInputMode: null,
      repeaterHandoff: null,
      visitorNickname: null,
    },
    messages,
    summaries: {},
    integratedAdvice: null,
    turnCountBySpecialist: {
      sei: messages.filter((m) => m.role === "user" && m.specialistId === "sei")
        .length,
      dou: 0,
      michi: 0,
      you: 0,
      tesou: 0,
    },
    specialist: {} as HallPublicSession["specialist"],
    targetTurns: 10,
  };
}

describe("hall undo turn", () => {
  it("直近の user+assistant を戻す", () => {
    const messages = [
      { role: "user" as const, content: "こんにちは", specialistId: "sei" as const },
      {
        role: "assistant" as const,
        content: "*微笑む* ようこそ",
        specialistId: "sei" as const,
      },
    ];
    const undo = computeUndoHallTurn(messages, "sei");
    expect(undo?.restoredUserText).toBe("こんにちは");
    expect(undo?.messages).toEqual([]);
  });

  it("やり直し可否とターン整合", () => {
    const session = miniSession([
      { role: "user", content: "a", specialistId: "sei" },
      { role: "assistant", content: "b", specialistId: "sei" },
    ]);
    expect(canUndoHallTurn({ session, specialistId: "sei", busy: false })).toBe(
      true,
    );
    const undo = computeUndoHallTurn(session.messages, "sei")!;
    const next = applyUndoToSession(session, "sei", undo);
    expect(next.turnCountBySpecialist.sei).toBe(0);
  });
});