import { createHash, timingSafeEqual } from "node:crypto";
import { db } from "@/lib/db";
import { readReminderLeadMinutes } from "@/lib/reminder-settings";
import { sendSms } from "@/lib/sms";
import { datesInMalaysiaBetween } from "@/lib/time";

type Schedule = {
  schedule_id: number;
  floor_id: number;
  collection_date: string;
  start_time: string;
};

type Resident = { user_id: number; phone_number: string };

function validAuthorization(header: string | null, secret: string): boolean {
  const provided = header?.startsWith("Bearer ") ? header.slice(7) : "";
  const providedHash = createHash("sha256").update(provided).digest();
  const secretHash = createHash("sha256").update(secret).digest();
  return timingSafeEqual(providedHash, secretHash);
}

function collectionTimeLabel(startTime: string): string {
  return new Intl.DateTimeFormat("en-MY", {
    timeZone: "Asia/Kuala_Lumpur",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(startTime));
}

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return Response.json({ error: "cron not configured" }, { status: 503 });
  if (!validAuthorization(request.headers.get("authorization"), secret)) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }

  let leadMinutes: number;
  try {
    leadMinutes = await readReminderLeadMinutes();
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : String(error) }, { status: 500 });
  }

  const now = new Date();
  const cutoff = new Date(now.getTime() + leadMinutes * 60_000);
  const { data: schedules, error: scheduleError } = await db
    .from("cw_collection_schedules")
    .select("schedule_id, floor_id, collection_date, start_time")
    .in("collection_date", datesInMalaysiaBetween(now, cutoff))
    .eq("schedule_status", "SCHEDULED")
    .gte("start_time", now.toISOString())
    .lte("start_time", cutoff.toISOString())
    .order("start_time");
  if (scheduleError) return Response.json({ error: scheduleError.message }, { status: 500 });

  let sent = 0;
  let failed = 0;
  let skipped = 0;
  const errors: { scheduleId: number; userId?: number; message: string }[] = [];

  for (const schedule of (schedules ?? []) as Schedule[]) {
    const { data: residents, error: residentError } = await db
      .from("cw_users")
      .select("user_id, phone_number")
      .eq("floor_id", schedule.floor_id)
      .eq("role_id", 1)
      .eq("account_status", "ACTIVE")
      .not("phone_number", "is", null)
      .neq("phone_number", "");
    if (residentError) {
      errors.push({ scheduleId: schedule.schedule_id, message: residentError.message });
      continue;
    }

    const timeLabel = collectionTimeLabel(schedule.start_time);
    const message = `Collection reminder: please place your garbage at the floor trash point for collection on ${schedule.collection_date} at ${timeLabel}.`;

    for (const resident of (residents ?? []) as Resident[]) {
      const idempotencyKey = `collection-reminder:${schedule.schedule_id}:${resident.user_id}`;
      const { data: log, error: claimError } = await db
        .from("cw_notification_logs")
        .upsert(
          {
            user_id: resident.user_id,
            schedule_id: schedule.schedule_id,
            message_text: message,
            recipient_phone: resident.phone_number,
            notification_type: "COLLECTION_REMINDER",
            delivery_status: "QUEUED",
            idempotency_key: idempotencyKey,
          },
          { onConflict: "idempotency_key", ignoreDuplicates: true },
        )
        .select("notification_id")
        .maybeSingle();
      if (claimError) {
        errors.push({ scheduleId: schedule.schedule_id, userId: resident.user_id, message: claimError.message });
        continue;
      }
      if (!log) {
        skipped += 1;
        continue;
      }

      const result = await sendSms(resident.phone_number, message);
      const { error: updateError } = await db
        .from("cw_notification_logs")
        .update({
          delivery_status: result.ok ? "SENT" : "FAILED",
          sent_at: result.ok ? new Date().toISOString() : null,
          provider_ref: result.ok ? result.providerRef : null,
          error_message: result.ok ? null : result.error,
        })
        .eq("notification_id", log.notification_id);
      if (updateError) {
        errors.push({ scheduleId: schedule.schedule_id, userId: resident.user_id, message: updateError.message });
        continue;
      }
      if (result.ok) sent += 1;
      else failed += 1;
    }
  }

  return Response.json(
    {
      schedules: schedules?.length ?? 0,
      sent,
      failed,
      skipped,
      errors,
    },
    { status: errors.length ? 500 : 200 },
  );
}
