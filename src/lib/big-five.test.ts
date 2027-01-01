import { describe, expect, it } from "vitest";
import {
  DEFAULT_BIG_FIVE_QUESTIONS,
  formatBigFiveForPrompt,
  neutralBigFiveAnswers,
  rawAverageToPercent,
  scoreBigFive,
} from "./big-five";

describe("ビッグファイブ（最小版）", () => {
  it("既定質問は 10 問で 5 因子をカバーする", () => {
    expect(DEFAULT_BIG_FIVE_QUESTIONS).toHaveLength(10);
    const traits = new Set(DEFAULT_BIG_FIVE_QUESTIONS.map((q) => q.trait));
    expect(traits.size).toBe(5);
  });

  it("素点平均 1→0、3→50、5→100", () => {
    expect(rawAverageToPercent(1)).toBe(0);
    expect(rawAverageToPercent(3)).toBe(50);
    expect(rawAverageToPercent(5)).toBe(100);
  });

  it("中庸回答は全因子おおよそ 50", () => {
    const scores = scoreBigFive(neutralBigFiveAnswers());
    for (const value of Object.values(scores)) {
      expect(value).toBe(50);
    }
  });

  it("逆転項目を正しく扱う", () => {
    const answers = neutralBigFiveAnswers();
    // 外向性: e1=5（正向）, e2=1（逆転→5） → 平均 5 → 100
    answers.e1 = 5;
    answers.e2 = 1;
    const scores = scoreBigFive(answers);
    expect(scores.extraversion).toBe(100);
  });

  it("欠けた回答や範囲外は例外", () => {
    expect(() => scoreBigFive({ e1: 3 })).toThrow(/missing answer/);
    const answers = neutralBigFiveAnswers();
    answers.e1 = 0;
    expect(() => scoreBigFive(answers)).toThrow(/1\.\.5/);
  });

  it("同じ回答なら同じスコア", () => {
    const answers = neutralBigFiveAnswers();
    expect(scoreBigFive(answers)).toEqual(scoreBigFive(answers));
  });

  it("プロンプト用文字列に日本語ラベルが入る", () => {
    const text = formatBigFiveForPrompt(scoreBigFive(neutralBigFiveAnswers()));
    expect(text).toContain("開放性:");
    expect(text).toContain("神経症傾向:");
  });
});
