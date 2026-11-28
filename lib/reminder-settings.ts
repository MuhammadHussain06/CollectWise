import "server-only";
import { db } from "@/lib/db";

export function validateReminderLeadMinutes(value: number): number {
  if (!Number.isSafeInteger(value) || value < 1 || value > 10080) {
    throw new Error("Reminder lead time must be between 1 and 10080 minutes.");
  }
  return value;
}

export async function readReminderLeadMinutes(): Promise<number> {
  const { data, error } = await db
    .from("cw_app_settings")
    .select("reminder_lead_minutes")
    .eq("singleton", true)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (data) return validateReminderLeadMinutes(data.reminder_lead_minutes);

  const configured = process.env.ALERT_LEAD_MINUTES;
  return configured === undefined || configured === "" ? 60 : validateReminderLeadMinutes(Number(configured));
}
