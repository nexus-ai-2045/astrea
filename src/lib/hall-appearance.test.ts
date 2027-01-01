import { describe, expect, it } from "vitest";
import {
  DEFAULT_HALL_APPEARANCE,
  hallBrightnessClassName,
  hallPortraitFrameClassName,
  hallShellClassName,
} from "./hall-appearance";

describe("館の見た目スイッチ", () => {
  it("既定値は暖色・標準・中サイズ・立ち絵オン", () => {
    expect(DEFAULT_HALL_APPEARANCE).toEqual({
      brightness: "normal",
      bgTone: "warm",
      portraitSize: "md",
      portraitVisible: true,
    });
  });

  it("背景トーンと明るさのクラスを切り替える", () => {
    expect(
      hallShellClassName({ ...DEFAULT_HALL_APPEARANCE, bgTone: "cool" }),
    ).toContain("hall-shell--bg-cool");
    expect(
      hallShellClassName(DEFAULT_HALL_APPEARANCE, "hall-shell--bg-v3-entry"),
    ).toContain("hall-shell--bg-v3-entry");
    expect(
      hallBrightnessClassName({
        ...DEFAULT_HALL_APPEARANCE,
        brightness: "dim",
      }),
    ).toContain("hall-shell--brightness-dim");
    expect(
      hallBrightnessClassName({
        ...DEFAULT_HALL_APPEARANCE,
        brightness: "bright",
      }),
    ).toContain("hall-shell--brightness-bright");
  });

  it("立ち絵サイズに応じたフレームクラスを返す", () => {
    expect(hallPortraitFrameClassName("sm")).toContain("h-[200px]");
    expect(hallPortraitFrameClassName("md")).toContain("h-[280px]");
    expect(hallPortraitFrameClassName("lg")).toContain("h-[360px]");
  });
});
