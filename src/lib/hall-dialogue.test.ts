import { describe, expect, it } from "vitest";
import {
  HALL_DIALOGUE_PHASES,
  dialogueProgressRatio,
  isDialogueArcComplete,
  nextDialoguePhase,
  resolveDialoguePhase,
} from "./hall-dialogue";
import { HALL_TARGET_TURNS } from "./hall-session";

describe("5往復の対話進行", () => {
  it("5 段階のフェーズが定義されている", () => {
    expect(HALL_DIALOGUE_PHASES).toHaveLength(5);
    expect(HALL_DIALOGUE_PHASES.map((p) => p.label)).toEqual([
      "安心できる会話",
      "気持ちを聴く",
      "映し返す",
      "核心の一言",
      "今夜の一手",
    ]);
    expect(HALL_TARGET_TURNS).toBe(5);
  });

  it("ターン数から現在フェーズを解決する", () => {
    expect(resolveDialoguePhase(0).id).toBe("rapport");
    expect(resolveDialoguePhase(1).id).toBe("rapport");
    expect(resolveDialoguePhase(3).id).toBe("mirror");
    expect(resolveDialoguePhase(5).id).toBe("action");
    expect(resolveDialoguePhase(9).id).toBe("action");
  });

  it("5往復完了と次フェーズ・進捗率を扱う", () => {
    expect(isDialogueArcComplete(4)).toBe(false);
    expect(isDialogueArcComplete(5)).toBe(true);
    expect(isDialogueArcComplete(6)).toBe(true);
    expect(nextDialoguePhase(4)?.id).toBe("action");
    expect(nextDialoguePhase(5)).toBeNull();
    expect(dialogueProgressRatio(0)).toBe(0);
    expect(dialogueProgressRatio(5)).toBe(1);
    expect(dialogueProgressRatio(8)).toBe(1);
  });

  it("異常なターン数でも落ちない", () => {
    expect(resolveDialoguePhase(Number.NaN).id).toBe("rapport");
    expect(resolveDialoguePhase(-3).id).toBe("rapport");
    expect(isDialogueArcComplete(-1)).toBe(false);
  });
});
