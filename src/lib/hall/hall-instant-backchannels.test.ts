import { describe, expect, it } from "vitest";
import { flattenHallScriptText, parseHallScript } from "@/lib/hall-script-parser";
import { INSTANT_BACKCHANNELS } from "./hall-instant-backchannels";

describe("INSTANT_BACKCHANNELS", () => {
  it("25 件すべてパーサー適合", () => {
    let count = 0;
    for (const list of Object.values(INSTANT_BACKCHANNELS)) {
      for (const item of list) {
        count += 1;
        expect(item.script).not.toMatch(/（|）|\(/);
        expect(item.script).not.toContain("**");
        const parsed = parseHallScript(item.script);
        expect(parsed.length).toBeGreaterThan(0);
        expect(flattenHallScriptText(parsed).trim().length).toBeGreaterThan(0);
      }
    }
    expect(count).toBe(25);
  });
});