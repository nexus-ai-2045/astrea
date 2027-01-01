import { describe, expect, it } from "vitest";
import { buildHallFallbackReply } from "./hall-llm";
import { HALL_SPECIALIST_IDS } from "./hall-specialists";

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

describe("館のフォールバック応答", () => {
  it("5キャラで口調と占術モチーフが違う（* ト書き）", () => {
    const replies = Object.fromEntries(
      HALL_SPECIALIST_IDS.map((id) => [
        id,
        buildHallFallbackReply({
          specialistId: id,
          topic: "人間関係",
          bloodType: "A",
          dayPillarLabel: "壬戌",
          turn: 1,
          entry: {
            birthTime: "21:15",
            tarotCardNumber: 0,
            tarotCardName: "愚者",
            tarotIsReversed: false,
            tarotDraws: threeDraws,
            lightChoices: {},
            palmFeatures: { life: "clear", head: "curve", heart: "up" },
            subDivination: null,
          },
        }),
      ]),
    );

    expect(replies.sei).toMatch(/星|答え/);
    expect(replies.sei).toMatch(/\*[^*]+\*/);
    expect(replies.sei).not.toMatch(/（.+）/);

    expect(replies.dou).toMatch(/自分の分|日柱|壬戌/);
    expect(replies.dou).toMatch(/\*[^*]+\*/);

    expect(replies.michi).toMatch(/ほほほ|見立て/);
    expect(replies.michi).toMatch(/\*[^*]+\*/);

    expect(replies.you).toMatch(/愚者|今の空気|結論から/);
    expect(replies.you).toMatch(/\*[^*]+\*/);

    expect(replies.tesou).toMatch(/手相見|生命線|くっきり/);
    expect(replies.tesou).toMatch(/\*[^*]+\*/);

    const set = new Set(Object.values(replies));
    expect(set.size).toBe(5);
  });

  it("最終往復フォールバックは持ち帰りと区切り確認で終わる", () => {
    for (const id of HALL_SPECIALIST_IDS) {
      const reply = buildHallFallbackReply({
        specialistId: id,
        topic: "人間関係",
        bloodType: "A",
        dayPillarLabel: "壬戌",
        turn: 10,
        entry: {
          birthTime: null,
          tarotCardNumber: 0,
          tarotCardName: "愚者",
          tarotIsReversed: true,
          tarotDraws: threeDraws,
          lightChoices: {},
          palmFeatures: { life: "clear", head: "curve", heart: "up" },
          subDivination: null,
        },
      });
      expect(reply).toMatch(/持ち帰るなら|持ち帰り/);
      expect(reply).toMatch(/大丈夫/);
      expect(reply).toMatch(/\*[^*]+\*/);
    }
  });

  it("手相フォールバックはフェーズごとに特徴を織り込む", () => {
    const entry = {
      birthTime: null,
      tarotCardNumber: null,
      tarotCardName: null,
      tarotIsReversed: null,
      tarotDraws: null,
      lightChoices: {},
      palmFeatures: { life: "soft", head: "long", heart: "fine" },
      subDivination: null,
    };
    const turns = [1, 2, 4, 7, 10].map((turn) =>
      buildHallFallbackReply({
        specialistId: "tesou",
        topic: "生き方",
        entry,
        turn,
      }),
    );

    expect(turns[0]).toMatch(/やわらかめ|長め|細やか/);
    expect(turns[1]).toMatch(/やわらかめ|生き方/);
    expect(turns[2]).toMatch(/長め|細やか|頭脳線|感情線/);
    expect(turns[3]).toMatch(/しっくり|メモ|深呼吸/);
    expect(turns[4]).toMatch(/持ち帰るなら|大丈夫/);
    expect(new Set(turns).size).toBe(5);
  });
});
