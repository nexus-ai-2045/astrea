import { describe, expect, it } from "vitest";
import { CRISIS_RESOURCES } from "./crisis-resources";
import { scoreBigFive, neutralBigFiveAnswers } from "./big-five";
import { calculateSaju } from "./saju";
import {
  HALL_SPECIALISTS,
  buildHallSystemPrompt,
  buildHallSummarySystemPrompt,
  getHallSpecialist,
  isHallSpecialistId,
} from "./hall-specialists";

describe("館の専門キャラ", () => {
  it("4 人（静・動・導・陽）が定義されている", () => {
    expect(HALL_SPECIALISTS).toHaveLength(4);
    expect(HALL_SPECIALISTS.map((s) => s.id)).toEqual([
      "sei",
      "dou",
      "michi",
      "you",
    ]);
  });

  it("id 判定と取得ができる", () => {
    expect(isHallSpecialistId("dou")).toBe(true);
    expect(isHallSpecialistId("saju")).toBe(false);
    expect(isHallSpecialistId("nope")).toBe(false);
    expect(getHallSpecialist("sei").shortLabel).toContain("アストレア");
  });

  it("全キャラの system prompt に安全層と窓口番号が入る", () => {
    const saju = calculateSaju("1990-05-15");
    const bigFive = scoreBigFive(neutralBigFiveAnswers());
    for (const s of HALL_SPECIALISTS) {
      const prompt = buildHallSystemPrompt({
        specialistId: s.id,
        topic: "人間関係",
        birthDate: "1990-05-15",
        bloodType: "A",
        saju,
        bigFive,
      });
      expect(prompt).toMatch(/AI の占い師/);
      expect(prompt).toMatch(/占いの演出を止める/);
      expect(prompt).toMatch(/有料の鑑定やサービスへ誘導しない/);
      expect(prompt).toMatch(/霊能力/);
      expect(prompt).toMatch(/罵倒/);
      for (const r of CRISIS_RESOURCES) {
        expect(prompt).toContain(`${r.name}: ${r.contact}`);
      }
    }
  });

  it("静には太陽星座が、動には日柱が、導には因子が入る", () => {
    const saju = calculateSaju("1990-05-15");
    const bigFive = scoreBigFive(neutralBigFiveAnswers());

    const seiPrompt = buildHallSystemPrompt({
      specialistId: "sei",
      topic: "目標",
      birthDate: "1990-05-15",
      saju,
      bigFive,
    });
    expect(seiPrompt).toContain("太陽星座:");
    expect(seiPrompt).toContain("牡牛座");

    const douPrompt = buildHallSystemPrompt({
      specialistId: "dou",
      topic: "目標",
      birthDate: "1990-05-15",
      saju,
      bigFive,
    });
    expect(douPrompt).toContain(saju.dayPillar.label);

    const michiPrompt = buildHallSystemPrompt({
      specialistId: "michi",
      topic: "目標",
      birthDate: "1990-05-15",
      saju,
      bigFive,
    });
    expect(michiPrompt).toContain("開放性:");
  });

  it("overrideSystemPrompt があればそれを優先する", () => {
    const prompt = buildHallSystemPrompt({
      specialistId: "sei",
      topic: "健康",
      birthDate: "2000-01-01",
      saju: calculateSaju("2000-01-01"),
      bigFive: scoreBigFive(neutralBigFiveAnswers()),
      overrideSystemPrompt: "DEBUG OVERRIDE ONLY",
    });
    expect(prompt).toBe("DEBUG OVERRIDE ONLY");
  });

  it("統合用 prompt にも安全層がある", () => {
    const prompt = buildHallSummarySystemPrompt();
    expect(prompt).toMatch(/核心の一言/);
    expect(prompt).toMatch(/AI の占い師/);
    expect(prompt).toMatch(/静・動・導・陽/);
    expect(prompt).toContain(CRISIS_RESOURCES[0].contact);
  });
});
