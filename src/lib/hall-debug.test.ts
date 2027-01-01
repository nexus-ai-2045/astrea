import { describe, expect, it } from "vitest";
import { calculateSaju } from "./saju";
import { getHallSpecialist } from "./hall-specialists";
import { scoreBigFive, neutralBigFiveAnswers } from "./big-five";
import {
  clampDebugTurnJump,
  jumpHallSessionToTurn,
} from "./hall-debug";
import type { HallPublicSession } from "./hall-session";

function sampleSession(): HallPublicSession {
  return {
    id: "debug-session",
    birthDate: "1990-01-01",
    bloodType: "A",
    topic: "人間関係",
    activeSpecialist: "sei",
    saju: calculateSaju("1990-01-01"),
    bigFive: scoreBigFive(neutralBigFiveAnswers()),
    entry: {
      birthTime: null,
      birthTimeUnknown: false,
      birthPlace: null,
      tarotCardNumber: null,
      tarotIsReversed: null,
      tarotCardName: null,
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
    messages: [
      {
        role: "user",
        content: "こんにちは",
        specialistId: "sei",
      },
      {
        role: "assistant",
        content: "ようこそ",
        specialistId: "sei",
      },
    ],
    summaries: {},
    integratedAdvice: null,
    turnCountBySpecialist: {
      sei: 1,
      dou: 0,
      michi: 0,
      you: 0,
      tesou: 0,
    },
    specialist: getHallSpecialist("sei"),
    targetTurns: 10,
  };
}

describe("館デバッグ往復ジャンプ", () => {
  it("1〜10 に丸める", () => {
    expect(clampDebugTurnJump(0)).toBe(1);
    expect(clampDebugTurnJump(3.9)).toBe(3);
    expect(clampDebugTurnJump(99)).toBe(10);
  });

  it("担当キャラの往復だけを差し替える", () => {
    const next = jumpHallSessionToTurn(sampleSession(), "michi", 5);
    expect(next.activeSpecialist).toBe("michi");
    expect(next.turnCountBySpecialist.michi).toBe(5);
    expect(next.turnCountBySpecialist.sei).toBe(1);
    expect(
      next.messages.filter((m) => m.specialistId === "michi" && m.role === "user"),
    ).toHaveLength(5);
  });
});
