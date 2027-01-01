import { describe, expect, it } from "vitest";
import { buildHallFallbackReply } from "./hall-llm";
import { HALL_SPECIALIST_IDS } from "./hall-specialists";

describe("館のフォールバック応答", () => {
  it("5キャラで口調と占術モチーフが違う", () => {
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
            lightChoices: {},
            palmFeatures: { life: "clear", head: "curve", heart: "up" },
          },
        }),
      ]),
    );

    expect(replies.sei).toMatch(/星|静｜アストレア/);
    expect(replies.sei).toMatch(/（.+）/);
    expect(replies.sei).toMatch(/もとも|象徴|当てはめ/);

    expect(replies.dou).toMatch(/新宿の母|ズバッ|血液型/);
    expect(replies.dou).toMatch(/（.+）/);
    expect(replies.dou).toMatch(/壬戌|日柱|当てはめ/);

    expect(replies.michi).toMatch(/ほほほ|メンター|気質/);
    expect(replies.michi).toMatch(/（.+）/);
    expect(replies.michi).toMatch(/そうじゃな|当てはめ/);

    expect(replies.you).toMatch(/陽だよ|やっほー|愚者/);
    expect(replies.you).toMatch(/（.+）/);
    expect(replies.you).toMatch(/正位置|めくった/);

    expect(replies.tesou).toMatch(/手｜手相見|AI の占い師/);
    expect(replies.tesou).toMatch(/（.+）/);
    expect(replies.tesou).toMatch(/くっきり|ゆるくカーブ|上向き|もともと/);

    const set = new Set(Object.values(replies));
    expect(set.size).toBe(5);
  });

  it("5往復目フォールバックは鑑定の区切りを明示する", () => {
    for (const id of HALL_SPECIALIST_IDS) {
      const reply = buildHallFallbackReply({
        specialistId: id,
        topic: "人間関係",
        bloodType: "A",
        dayPillarLabel: "壬戌",
        turn: 5,
        entry: {
          birthTime: null,
          tarotCardNumber: 0,
          tarotCardName: "愚者",
          tarotIsReversed: true,
          lightChoices: {},
          palmFeatures: { life: "clear", head: "curve", heart: "up" },
        },
      });
      expect(reply).toMatch(/区切り|鑑定終了|今夜/);
    }
  });

  it("手相フォールバックは 5 往復で特徴を織り込む", () => {
    const entry = {
      birthTime: null,
      tarotCardNumber: null,
      tarotCardName: null,
      tarotIsReversed: null,
      lightChoices: {},
      palmFeatures: { life: "soft", head: "long", heart: "fine" },
    };
    const turns = [1, 2, 3, 4, 5].map((turn) =>
      buildHallFallbackReply({
        specialistId: "tesou",
        topic: "生き方",
        entry,
        turn,
      }),
    );

    expect(turns[0]).toMatch(/やわらかめ|長め|細やか/);
    expect(turns[1]).toMatch(/やわらかめ|生き方/);
    expect(turns[2]).toMatch(/長め|細やか/);
    expect(turns[3]).toMatch(/核心|やわらかめ|長め|細やか/);
    expect(turns[4]).toMatch(/今夜の一手|長め|細やか/);
    expect(new Set(turns).size).toBe(5);
  });
});
