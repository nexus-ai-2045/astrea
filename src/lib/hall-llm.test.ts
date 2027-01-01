import { describe, expect, it } from "vitest";
import { buildHallFallbackReply } from "./hall-llm";
import { HALL_SPECIALIST_IDS } from "./hall-specialists";

describe("館のフォールバック応答", () => {
  it("4キャラで口調と占術モチーフが違う", () => {
    const replies = Object.fromEntries(
      HALL_SPECIALIST_IDS.map((id) => [
        id,
        buildHallFallbackReply({
          specialistId: id,
          topic: "人間関係",
          bloodType: "A",
          dayPillarLabel: "壬戌",
          entry: {
            birthTime: "21:15",
            tarotCardNumber: 0,
            tarotCardName: "愚者",
            lightChoices: {},
          },
        }),
      ]),
    );

    expect(replies.sei).toMatch(/星|静｜アストレア/);
    expect(replies.sei).toMatch(/ゆっくり|余白|深呼吸/);

    expect(replies.dou).toMatch(/新宿の母|ズバッ|血液型/);
    expect(replies.dou).toMatch(/壬戌|一呼吸/);

    expect(replies.michi).toMatch(/ほほほ|メンター|気質/);
    expect(replies.michi).toMatch(/そうじゃな|無理に急ぐことはないぞ/);

    expect(replies.you).toMatch(/陽だよ|やっほー|愚者/);
    expect(replies.you).toMatch(/逆位置|人間関係|連絡/);

    const set = new Set(Object.values(replies));
    expect(set.size).toBe(4);
  });
});
