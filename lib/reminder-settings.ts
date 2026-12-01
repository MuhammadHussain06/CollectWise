import "server-only";
import { db } from "@/lib/db";
import type { SmsSettings } from "@/lib/types";


export function validateReminderLeadMinutes(value: number): number {
  if (!Number.isSafeInteger(value) || value < 1 || value > 10080) {
    throw new Error("Reminder lead time must be between 1 and 10080 minutes.");
  }
  return value;
}

export async function readSmsSettings(): Promise<SmsSettings> {
  const { data, error } = await db
    .from("cw_app_settings")
    .select("reminder_lead_minutes, reminders_enabled, collected_sms_enabled")
    .eq("singleton", true)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (data) {
    return {
      reminderLeadMinutes: validateReminderLeadMinutes(data.reminder_lead_minutes),
      remindersEnabled: data.reminders_enabled,
      collectedSmsEnabled: data.collected_sms_enabled,
    };
  }

  const configured = process.env.ALERT_LEAD_MINUTES;
  return {
    reminderLeadMinutes:
      configured === undefined || configured === "" ? 60 : validateReminderLeadMinutes(Number(configured)),
    remindersEnabled: true,
    collectedSmsEnabled: true,
  };
}
