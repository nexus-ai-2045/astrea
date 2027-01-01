import { describe, expect, it } from "vitest";
import { hallBoothPropSrc } from "./hall-booth-props";

describe("hall booth props", () => {
  it("4 占術に卓上道具パス", () => {
    expect(hallBoothPropSrc("sei")).toBe(
      "/images/props/prop-astrology-chart.webp",
    );
    expect(hallBoothPropSrc("dou")).toContain("prop-shichu-meishiki");
    expect(hallBoothPropSrc("michi")).toContain("prop-wizard-runes");
    expect(hallBoothPropSrc("tesou")).toContain("prop-palmistry-kit");
    expect(hallBoothPropSrc("you")).toBeNull();
  });
});