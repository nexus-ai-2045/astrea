import { afterEach, describe, expect, it } from "vitest";
import {
  decodeResumeLinkToken,
  encodeResumeLinkToken,
  mintResumeTokenId,
} from "./hall-resume-token";

describe("resume token", () => {
  const prev = process.env.HALL_RESUME_SECRET;
  afterEach(() => {
    process.env.HALL_RESUME_SECRET = prev;
  });

  it("署名付きトークンの往復", () => {
    process.env.HALL_RESUME_SECRET = "test-secret-at-least-16-chars";
    const rid = mintResumeTokenId();
    const token = encodeResumeLinkToken({
      rid,
      specialistId: "sei",
      exp: Date.now() + 60_000,
    });
    const decoded = decodeResumeLinkToken(token);
    expect(decoded?.rid).toBe(rid);
    expect(decoded?.specialistId).toBe("sei");
  });
});