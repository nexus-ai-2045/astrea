import { describe, expect, it } from "vitest";
import { isScrollNearBottom, shouldStickChatToBottom } from "./hall-chat-scroll";

describe("hall chat scroll", () => {
  it("下端付近だけ自動追従", () => {
    expect(isScrollNearBottom(80, 200, 100)).toBe(true);
    expect(isScrollNearBottom(0, 400, 100)).toBe(false);
    expect(
      shouldStickChatToBottom({ nearBottom: true, userPinned: false }),
    ).toBe(true);
    expect(
      shouldStickChatToBottom({ nearBottom: false, userPinned: true }),
    ).toBe(false);
  });
});