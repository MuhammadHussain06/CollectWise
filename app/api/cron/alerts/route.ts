import { createHash, timingSafeEqual } from "node:crypto";
import { sendCollectedNotices } from "@/lib/collected-notices";
import { db } from "@/lib/db";
import { emptyTally, notifyOnce, type NotificationTally } from "@/lib/notify";
import { readSmsSettings } from "@/lib/reminder-settings";
import { reminderMessage } from "@/lib/sms-text";
import { datesInMalaysiaBetween } from "@/lib/time";

type Schedule = {
  schedule_id: number;
  floor_id: number;
  start_time: string;
  floor: { floor_number: number };
};

type Resident = { user_id: number; phone_number: string };

function validAuthorization(header: string | null, secret: string): boolean {
  const provided = header?.startsWith("Bearer ") ? header.slice(7) : "";
  const providedHash = createHash("sha256").update(provided).digest();
  const secretHash = createHash("sha256").update(secret).digest();
  return timingSafeEqual(providedHash, secretHash);
}

async function sendReminders(): Promise<(NotificationTally & { schedules: number }) | { disabled: true }> {
  const settings = await readSmsSettings();
  if (!settings.remindersEnabled) return { disabled: true };
  const now = new Date();
  const cutoff = new Date(now.getTime() + settings.reminderLeadMinutes * 60_000);
  const { data: schedules, error: scheduleError } = await db
    .from("cw_collection_schedules")
    .select("schedule_id, floor_id, start_time, floor:cw_floors!inner(floor_number)")
    .in("collection_date", datesInMalaysiaBetween(now, cutoff))
    .eq("schedule_status", "SCHEDULED")
    .gte("start_time", now.toISOString())
    .lte("start_time", cutoff.toISOString())
    .order("start_time");
  if (scheduleError) throw new Error(scheduleError.message);

  const tally = emptyTally();
  for (const schedule of (schedules ?? []) as unknown as Schedule[]) {
    const { data: residents, error: residentError } = await db
      .from("cw_users")
      .select("user_id, phone_number")
      .eq("floor_id", schedule.floor_id)
      .eq("role_id", 1)
      .eq("account_status", "ACTIVE")
      .not("phone_number", "is", null)
      .neq("phone_number", "");
    if (residentError) throw new Error(residentError.message);

    const message = reminderMessage(schedule.floor.floor_number, schedule.start_time);
    for (const resident of (residents ?? []) as Resident[]) {
      await notifyOnce(
        {
          userId: resident.user_id,
          scheduleId: schedule.schedule_id,
          phone: resident.phone_number,
          message,
          type: "COLLECTION_REMINDER",
          idempotencyKey: `collection-reminder:${schedule.schedule_id}:${resident.user_id}`,
        },
        tally,
      );
    }
  }
  return { schedules: schedules?.length ?? 0, ...tally };
}

// Each job runs on its own, so a failure in one does not block the other.
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return Response.json({ error: "cron not configured" }, { status: 503 });
  if (!validAuthorization(request.headers.get("authorization"), secret)) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }

  const [reminders, collected] = await Promise.allSettled([sendReminders(), sendCollectedNotices()]);
  const result = (outcome: PromiseSettledResult<unknown>) =>
    outcome.status === "fulfilled"
      ? outcome.value
      : { error: outcome.reason instanceof Error ? outcome.reason.message : String(outcome.reason) };

  return Response.json(
    { reminders: result(reminders), collected: result(collected) },
    { status: reminders.status === "rejected" || collected.status === "rejected" ? 500 : 200 },
  );
}
