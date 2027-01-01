import { describe, expect, it } from "vitest";
import { resolveBirthMetaInput } from "./hall-birth-meta";

describe("出生メタ", () => {
  it("未入力時刻は birthTimeUnknown", () => {
    const r = resolveBirthMetaInput({});
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.value.birthTimeUnknown).toBe(true);
    expect(r.value.birthTime).toBeNull();
  });

  it("時刻と unknown 同時は拒否", () => {
    const r = resolveBirthMetaInput({
      birthTime: "12:00",
      birthTimeUnknown: true,
    });
    expect(r.ok).toBe(false);
  });
});