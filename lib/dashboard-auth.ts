import "server-only";
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

export const DASHBOARD_COOKIE = "cw-dashboard-session";
const SESSION_SECONDS = 8 * 60 * 60;

function sign(payload: string, password: string, serverSecret: string): string {
  return createHmac("sha256", serverSecret).update(`${password}.${payload}`).digest("base64url");
}

export function createDashboardSessionToken(
  password: string,
  serverSecret: string,
  now = Date.now(),
  sessionSeconds = SESSION_SECONDS,
): string {
  const expiresAt = Math.floor(now / 1000) + sessionSeconds;
  const payload = `${expiresAt}.${randomBytes(16).toString("base64url")}`;
  return `${payload}.${sign(payload, password, serverSecret)}`;
}

export function verifyDashboardSessionToken(
  token: string,
  password: string,
  serverSecret: string,
  now = Date.now(),
): boolean {
  const [expiresAt, nonce, signature, ...rest] = token.split(".");
  if (!expiresAt || !nonce || !signature || rest.length || !/^\d+$/.test(expiresAt)) return false;
  if (Number(expiresAt) <= Math.floor(now / 1000)) return false;

  const payload = `${expiresAt}.${nonce}`;
  const expected = Buffer.from(sign(payload, password, serverSecret), "base64url");
  const actual = Buffer.from(signature, "base64url");
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

export async function hasDashboardSession(): Promise<boolean> {
  const password = process.env.DASHBOARD_PASSWORD;
  const serverSecret = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!password || !serverSecret) return false;
  const value = (await cookies()).get(DASHBOARD_COOKIE)?.value;
  return value ? verifyDashboardSessionToken(value, password, serverSecret) : false;
}

export async function requireDashboardSession(): Promise<void> {
  if (!(await hasDashboardSession())) redirect("/dashboard?login=required");
}

export async function setDashboardSession(): Promise<void> {
  const password = process.env.DASHBOARD_PASSWORD;
  const serverSecret = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!password) throw new Error("DASHBOARD_PASSWORD is not configured");
  if (!serverSecret) throw new Error("SUPABASE_SERVICE_ROLE_KEY is not configured");
  (await cookies()).set(DASHBOARD_COOKIE, createDashboardSessionToken(password, serverSecret), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_SECONDS,
  });
}

export async function clearDashboardSession(): Promise<void> {
  (await cookies()).delete(DASHBOARD_COOKIE);
}
