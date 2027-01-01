import { describe, expect, it } from "vitest";
import { HALL_DIALOGUE_PHASES } from "./hall-dialogue";
import { HALL_SPECIALISTS } from "./hall-specialists";
import {
  collectHallPublicCopy,
  findHallUiJargon,
  HALL_TRAIT_LABELS_SOFT,
} from "./hall-ui-copy";

describe("館のお客さん向け文言", () => {
  it("専門用語が UI 向け文言に出ていない", () => {
    expect(findHallUiJargon()).toEqual([]);
  });

  it("占術ラベルが5人で分かれている", () => {
    expect(HALL_SPECIALISTS.map((s) => s.craft)).toEqual([
      "西洋占星術・タロット",
      "四柱推命・易／姓名判断",
      "数秘術・ルーン",
      "タロット・オラクル",
      "手相・数秘術",
    ]);
  });

  it("対話フェーズ表示にラポール等の専門語がない", () => {
    const labels = HALL_DIALOGUE_PHASES.map((p) => `${p.label}${p.hint}`).join(
      "\n",
    );
    expect(labels).not.toMatch(/ラポール|コールドリーディング|リフレーミング|ビッグファイブ/);
  });

  it("気質のやわらかい呼び名が揃っている", () => {
    expect(Object.values(HALL_TRAIT_LABELS_SOFT).join("")).not.toMatch(
      /ビッグファイブ|神経症/,
    );
    expect(collectHallPublicCopy().length).toBeGreaterThan(10);
  });
});
