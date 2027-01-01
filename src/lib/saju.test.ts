import { describe, expect, it } from "vitest";
import {
  calculateSaju,
  dayPillarFromBirthDate,
  fiveElementsFromDayPillar,
  formatSajuForPrompt,
} from "./saju";

describe("四柱推命（最小版）", () => {
  it("基準日 1900-01-01 は日柱 甲戌", () => {
    expect(dayPillarFromBirthDate("1900-01-01")).toEqual({
      stem: "甲",
      branch: "戌",
      label: "甲戌",
    });
  });

  it("同じ生年月日なら日柱は決定的", () => {
    const a = dayPillarFromBirthDate("1990-05-15");
    const b = dayPillarFromBirthDate("1990-05-15");
    expect(a).toEqual(b);
  });

  it("翌日は六十干支が1進む", () => {
    const d0 = dayPillarFromBirthDate("2000-01-01");
    const d1 = dayPillarFromBirthDate("2000-01-02");
    const stems = ["甲", "乙", "丙", "丁", "戊", "己", "庚", "辛", "壬", "癸"];
    const branches = [
      "子",
      "丑",
      "寅",
      "卯",
      "辰",
      "巳",
      "午",
      "未",
      "申",
      "酉",
      "戌",
      "亥",
    ];
    expect(d1.stem).toBe(stems[(stems.indexOf(d0.stem) + 1) % 10]);
    expect(d1.branch).toBe(branches[(branches.indexOf(d0.branch) + 1) % 12]);
  });

  it("60日後は同じ日柱に戻る", () => {
    expect(dayPillarFromBirthDate("2000-01-01")).toEqual(
      dayPillarFromBirthDate("2000-03-01"),
    );
  });

  it("五行バランスは天干・地支の要素を数える", () => {
    const pillar = { stem: "甲" as const, branch: "子" as const, label: "甲子" };
    expect(fiveElementsFromDayPillar(pillar)).toEqual({
      木: 1,
      火: 0,
      土: 0,
      金: 0,
      水: 1,
    });
  });

  it("calculateSaju は日柱と五行をまとめて返す", () => {
    const result = calculateSaju("1990-05-15");
    expect(result.birthDate).toBe("1990-05-15");
    expect(result.dayPillar.label).toHaveLength(2);
    expect(Object.keys(result.fiveElements)).toEqual(["木", "火", "土", "金", "水"]);
    const total = Object.values(result.fiveElements).reduce((a, b) => a + b, 0);
    expect(total).toBe(2);
  });

  it("不正な日付は例外", () => {
    expect(() => calculateSaju("1990/05/15")).toThrow(/YYYY-MM-DD/);
    expect(() => calculateSaju("1990-02-30")).toThrow(/invalid calendar date/);
  });

  it("プロンプト用文字列に日柱と五行が含まれる", () => {
    const text = formatSajuForPrompt(calculateSaju("1990-05-15"));
    expect(text).toContain("日柱:");
    expect(text).toContain("五行バランス:");
  });
});
