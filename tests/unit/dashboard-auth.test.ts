import { describe, expect, it } from "vitest";
import { createDashboardSessionToken, verifyDashboardSessionToken } from "@/lib/dashboard-auth";

describe("dashboard session token", () => {
  const password = "test-dashboard-password";
  const serverSecret = "random-backend-secret";
  const now = new Date("2026-11-28T00:00:00Z").getTime();

  it("accepts a valid session and rejects tampering or another password", () => {
    const token = createDashboardSessionToken(password, serverSecret, now);

    expect(verifyDashboardSessionToken(token, password, serverSecret, now)).toBe(true);
    expect(verifyDashboardSessionToken(`${token}x`, password, serverSecret, now)).toBe(false);
    expect(verifyDashboardSessionToken(token, "different-password", serverSecret, now)).toBe(false);
    expect(verifyDashboardSessionToken(token, password, "different-secret", now)).toBe(false);
  });

  it("rejects expired and malformed sessions", () => {
    const token = createDashboardSessionToken(password, serverSecret, now);

    expect(verifyDashboardSessionToken(token, password, serverSecret, now + 8 * 60 * 60 * 1000)).toBe(false);
    expect(verifyDashboardSessionToken("not-a-session", password, serverSecret, now)).toBe(false);
  });
});
