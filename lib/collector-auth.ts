import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createDashboardSessionToken, verifyDashboardSessionToken } from "./dashboard-auth";

export const COLLECTOR_COOKIE = "cw-collector-session";
const SESSION_SECONDS = 30 * 24 * 60 * 60;

// Prefixed so a dashboard session can never pass as a collector session.
function signingValue(pin: string): string {
  return `collector:${pin}`;
}

export async function hasCollectorSession(): Promise<boolean> {
  const pin = process.env.COLLECTOR_PIN;
  const serverSecret = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!pin || !serverSecret) return false;
  const value = (await cookies()).get(COLLECTOR_COOKIE)?.value;
  return value ? verifyDashboardSessionToken(value, signingValue(pin), serverSecret) : false;
}

export async function requireCollectorSession(): Promise<void> {
  if (!(await hasCollectorSession())) redirect("/checkin?pin=required");
}

export async function setCollectorSession(): Promise<void> {
  const pin = process.env.COLLECTOR_PIN;
  const serverSecret = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!pin) throw new Error("COLLECTOR_PIN is not configured");
  if (!serverSecret) throw new Error("SUPABASE_SERVICE_ROLE_KEY is not configured");
  (await cookies()).set(COLLECTOR_COOKIE, createDashboardSessionToken(signingValue(pin), serverSecret, Date.now(), SESSION_SECONDS), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_SECONDS,
  });
}
