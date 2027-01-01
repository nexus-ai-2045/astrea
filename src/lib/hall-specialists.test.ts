import { describe, expect, it } from "vitest";
import { CRISIS_RESOURCES } from "./crisis-resources";
import { scoreBigFive, neutralBigFiveAnswers } from "./big-five";
import { calculateSaju } from "./saju";
import {
  HALL_SPECIALISTS,
  buildHallSystemPrompt,
  buildHallSummarySystemPrompt,
  buildHallUserPrompt,
  getHallSpecialist,
  hallGreetingLine,
  isHallSpecialistId,
} from "./hall-specialists";

const threeDraws = [
  {
    slot: "air" as const,
    cardNumber: 0,
    cardName: "愚者",
    isReversed: false,
  },
  {
    slot: "hook" as const,
    cardNumber: 1,
    cardName: "魔術師",
    isReversed: true,
  },
  {
    slot: "key" as const,
    cardNumber: 17,
    cardName: "星",
    isReversed: false,
  },
];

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
    expect(getHallSpecialist("you").craft).toContain("タロット");
    expect(getHallSpecialist("tesou").craft).toContain("手相");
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
      expect(prompt).toMatch(/演出とト書きを止める|占いの演出/);
      expect(prompt).toMatch(/有料鑑定や別サービスへ誘導しない/);
      expect(prompt).toMatch(/霊能力/);
      expect(prompt).toMatch(/罵倒/);
      expect(prompt).toContain(s.craft);
      expect(prompt).toMatch(/10分セッション|フェーズ/);
      expect(prompt).toMatch(/答え先出し|持ち帰り/);
      expect(prompt).toMatch(/半角 `\*…\*`|所作・環境/);
      expect(prompt).not.toMatch(/必ず開かれた問いかけで終わる/);
      for (const r of CRISIS_RESOURCES) {
        expect(prompt).toContain(`${r.name}: ${r.contact}`);
      }
    }
  });

  it("user prompt に往復番号を注入し、他ブース履歴を絞る", () => {
    const prompt = buildHallUserPrompt({
      specialistId: "you",
      turn: 10,
      targetTurns: 10,
      message: "うん、メモにする",
      history: [
        { role: "user", content: "好きな人に連絡したい", specialistId: "sei" },
        { role: "assistant", content: "星座の話", specialistId: "sei" },
        { role: "user", content: "カード見て", specialistId: "you" },
        { role: "assistant", content: "愚者だね", specialistId: "you" },
      ],
    });
    expect(prompt).toMatch(/いまの往復: 10 \/ 10/);
    expect(prompt).toMatch(/最終ターン|処方箋/);
    expect(prompt).toContain("カード見て");
    expect(prompt).not.toContain("星座の話");
    expect(prompt).toMatch(/定跡/);
    expect(prompt).not.toMatch(/短く返答してください/);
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
        tarotDraws: null,
        lightChoices: {},
        palmFeatures: {},
        subDivination: null,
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
    expect(michiPrompt).toContain("誕生数");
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
        tarotDraws: threeDraws,
        lightChoices: {},
        palmFeatures: {},
        subDivination: null,
      },
    });
    expect(youPrompt).toContain("愚者");
    expect(youPrompt).toContain("魔術師");
    expect(youPrompt).toContain("星");
    expect(youPrompt).toContain("今の空気");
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
        tarotDraws: null,
        lightChoices: {},
        palmFeatures: { life: "clear", head: "curve", heart: "fine" },
        subDivination: null,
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
    expect(prompt).toMatch(/【占いの定跡】/);
    expect(prompt).not.toMatch(/寄り添い／核心の一言/);
    expect(prompt).toMatch(/AI の占い師/);
    expect(prompt).toContain("動｜新宿の母");
    expect(prompt).toContain(CRISIS_RESOURCES[0].contact);
  });

  it("導と陽と手の口調個性が出迎えとプロンプトに出る", () => {
    expect(hallGreetingLine("michi")).toMatch(/ほほほ/);
    expect(hallGreetingLine("you")).toMatch(/やっほー|陽/);
    expect(hallGreetingLine("tesou")).toMatch(/手相見|積み重ね/);
    for (const id of ["sei", "dou", "michi", "you", "tesou"] as const) {
      expect(hallGreetingLine(id)).toMatch(/\*[^*]+\*/);
      expect(hallGreetingLine(id)).toMatch(/占いたい/);
      expect(hallGreetingLine(id)).not.toMatch(/（.+）/);
    }
    expect(hallGreetingLine("michi")).not.toMatch(/ほほえとむ/);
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
    expect(michi).toMatch(/ほほほ/);

    const you = buildHallSystemPrompt({
      specialistId: "you",
      topic: "恋愛",
      birthDate: "1990-05-15",
      saju: calculateSaju("1990-05-15"),
      bigFive: scoreBigFive(neutralBigFiveAnswers()),
    });
    expect(you).toMatch(/逆位置|ギャル|スリーカード|3 枚/);
    expect(buildHallSummarySystemPrompt("michi")).toMatch(/ほほほ/);
    expect(buildHallSummarySystemPrompt("you")).toMatch(/ギャル口調/);
    expect(buildHallSummarySystemPrompt("tesou")).toMatch(/手相見|積み重ね/);
  });
});
