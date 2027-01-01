import { describe, expect, it } from "vitest";
import { CRISIS_RESOURCES } from "./crisis-resources";
import { scoreBigFive, neutralBigFiveAnswers } from "./big-five";
import { calculateSaju } from "./saju";
import {
  HALL_SPECIALISTS,
  buildHallSystemPrompt,
  buildHallSummarySystemPrompt,
  getHallSpecialist,
  hallGreetingLine,
  isHallSpecialistId,
} from "./hall-specialists";

describe("館の専門キャラ", () => {
  it("5 人（静・動・導・陽・手）が定義されている", () => {
    expect(HALL_SPECIALISTS).toHaveLength(5);
    expect(HALL_SPECIALISTS.map((s) => s.id)).toEqual([
      "sei",
      "dou",
      "michi",
      "you",
      "tesou",
    ]);
  });

  it("id 判定と取得ができる", () => {
    expect(isHallSpecialistId("dou")).toBe(true);
    expect(isHallSpecialistId("tesou")).toBe(true);
    expect(isHallSpecialistId("saju")).toBe(false);
    expect(isHallSpecialistId("nope")).toBe(false);
    expect(getHallSpecialist("sei").shortLabel).toContain("アストレア");
    expect(getHallSpecialist("you").craft).toBe("タロット占い");
    expect(getHallSpecialist("tesou").craft).toBe("手相占い");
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
      expect(prompt).toContain(s.craft);
      expect(prompt).toMatch(/5 往復の会話構造|往復目/);
      expect(prompt).toMatch(/理屈説明|もともとの意味|核心の一言|前向きな送り出し/);
      expect(prompt).toMatch(/ト書き|情景/);
      for (const r of CRISIS_RESOURCES) {
        expect(prompt).toContain(`${r.name}: ${r.contact}`);
      }
    }
  });

  it("占術コンテキストがキャラごとに分離される", () => {
    const saju = calculateSaju("1990-05-15");
    const bigFive = scoreBigFive(neutralBigFiveAnswers());

    const seiPrompt = buildHallSystemPrompt({
      specialistId: "sei",
      topic: "目標",
      birthDate: "1990-05-15",
      saju,
      bigFive,
      entry: {
        birthTime: "07:10",
        tarotCardNumber: null,
        tarotCardName: null,
        tarotIsReversed: null,
        lightChoices: {},
        palmFeatures: {},
      },
    });
    expect(seiPrompt).toContain("太陽星座:");
    expect(seiPrompt).toContain("牡牛座");
    expect(seiPrompt).toContain("07:10");
    expect(seiPrompt).not.toContain("### 四柱推命");

    const douPrompt = buildHallSystemPrompt({
      specialistId: "dou",
      topic: "目標",
      birthDate: "1990-05-15",
      bloodType: "B",
      saju,
      bigFive,
    });
    expect(douPrompt).toContain(saju.dayPillar.label);
    expect(douPrompt).toContain("血液型");
    expect(douPrompt).not.toContain("### 西洋占星術");

    const michiPrompt = buildHallSystemPrompt({
      specialistId: "michi",
      topic: "目標",
      birthDate: "1990-05-15",
      saju,
      bigFive,
    });
    expect(michiPrompt).toContain("開放性:");
    expect(michiPrompt).not.toContain("### タロット占い");

    const youPrompt = buildHallSystemPrompt({
      specialistId: "you",
      topic: "目標",
      birthDate: "1990-05-15",
      saju,
      bigFive,
      entry: {
        birthTime: null,
        tarotCardNumber: 0,
        tarotCardName: "愚者",
        tarotIsReversed: false,
        lightChoices: {},
        palmFeatures: {},
      },
    });
    expect(youPrompt).toContain("愚者");
    expect(youPrompt).toContain("タロット");
    expect(youPrompt).not.toContain("### 性格分析");

    const tesouPrompt = buildHallSystemPrompt({
      specialistId: "tesou",
      topic: "生き方",
      birthDate: "1990-05-15",
      saju,
      bigFive,
      entry: {
        birthTime: null,
        tarotCardNumber: null,
        tarotCardName: null,
        tarotIsReversed: null,
        lightChoices: {},
        palmFeatures: { life: "clear", head: "curve", heart: "fine" },
      },
    });
    expect(tesouPrompt).toContain("手相占い");
    expect(tesouPrompt).toContain("くっきり");
    expect(tesouPrompt).toContain("ゆるくカーブ");
    expect(tesouPrompt).toContain("細やか");
    expect(tesouPrompt).not.toContain("### タロット占い");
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

  it("まとめ用 prompt にも安全層がある", () => {
    const prompt = buildHallSummarySystemPrompt("dou");
    expect(prompt).toMatch(/核心の一言/);
    expect(prompt).toMatch(/AI の占い師/);
    expect(prompt).toContain("動｜新宿の母");
    expect(prompt).toContain(CRISIS_RESOURCES[0].contact);
  });

  it("導と陽と手の口調個性が出迎えとプロンプトに出る", () => {
    expect(hallGreetingLine("michi")).toMatch(/ほほほ/);
    expect(hallGreetingLine("you")).toMatch(/やっほー|陽/);
    expect(hallGreetingLine("tesou")).toMatch(/手相見|積み重ね/);
    for (const id of ["sei", "dou", "michi", "you", "tesou"] as const) {
      expect(hallGreetingLine(id)).toMatch(/（.+）/);
    }
    expect(getHallSpecialist("michi").blurb).toMatch(/魔法使い|ほほほ/);
    expect(getHallSpecialist("you").blurb).toMatch(/ギャル|ガチ勢|恋愛/);
    expect(getHallSpecialist("tesou").blurb).toMatch(/手に滲む|手相見/);

    const michi = buildHallSystemPrompt({
      specialistId: "michi",
      topic: "人間関係",
      birthDate: "1990-05-15",
      saju: calculateSaju("1990-05-15"),
      bigFive: scoreBigFive(neutralBigFiveAnswers()),
    });
    expect(michi).toMatch(/ほほほ|おじいちゃん魔法使い/);

    const you = buildHallSystemPrompt({
      specialistId: "you",
      topic: "恋愛",
      birthDate: "1990-05-15",
      saju: calculateSaju("1990-05-15"),
      bigFive: scoreBigFive(neutralBigFiveAnswers()),
    });
    expect(you).toMatch(/逆位置|恋愛経験|ギャル/);
    expect(buildHallSummarySystemPrompt("michi")).toMatch(/ほほほ/);
    expect(buildHallSummarySystemPrompt("you")).toMatch(/ギャル口調/);
    expect(buildHallSummarySystemPrompt("tesou")).toMatch(/手相見|積み重ね/);
  });
});
