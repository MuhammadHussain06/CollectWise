import { describe, expect, it } from "vitest";
import { clearLoginFailures, isLoginBlocked, recordLoginFailure } from "@/lib/login-limit";

describe("login limit", () => {
  it("blocks after 5 failures within a minute", () => {
    const now = 1_000_000;
    for (let i = 0; i < 4; i++) recordLoginFailure("ip-a", now + i);
    expect(isLoginBlocked("ip-a", now + 5)).toBe(false);
    recordLoginFailure("ip-a", now + 5);
    expect(isLoginBlocked("ip-a", now + 6)).toBe(true);
  });

  it("unblocks once the failures are older than a minute", () => {
    const now = 2_000_000;
    for (let i = 0; i < 5; i++) recordLoginFailure("ip-b", now);
    expect(isLoginBlocked("ip-b", now + 60_001)).toBe(false);
  });

  it("tracks each caller separately and clears on success", () => {
    const now = 3_000_000;
    for (let i = 0; i < 5; i++) recordLoginFailure("ip-c", now);
    expect(isLoginBlocked("ip-d", now)).toBe(false);
    clearLoginFailures("ip-c");
    expect(isLoginBlocked("ip-c", now)).toBe(false);
  });
});
