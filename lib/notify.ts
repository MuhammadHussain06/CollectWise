import "server-only";
import { db } from "./db";
import { sendSms } from "./sms";

export type NotificationTally = { sent: number; failed: number; skipped: number };

export function emptyTally(): NotificationTally {
  return { sent: 0, failed: 0, skipped: 0 };
}

type Notification = {
  userId: number;
  scheduleId: number;
  phone: string;
  message: string;
  type: "COLLECTION_REMINDER" | "COLLECTION_DONE";
  idempotencyKey: string;
};

// The idempotency key is claimed before sending, so overlapping runs never text a resident twice.
export async function notifyOnce(notification: Notification, tally: NotificationTally): Promise<void> {
  const { data: log, error: claimError } = await db
    .from("cw_notification_logs")
    .upsert(
      {
        user_id: notification.userId,
        schedule_id: notification.scheduleId,
        message_text: notification.message,
        recipient_phone: notification.phone,
        notification_type: notification.type,
        delivery_status: "QUEUED",
        idempotency_key: notification.idempotencyKey,
      },
      { onConflict: "idempotency_key", ignoreDuplicates: true },
    )
    .select("notification_id")
    .maybeSingle();
  if (claimError) throw new Error(claimError.message);
  if (!log) {
    tally.skipped += 1;
    return;
  }

  const result = await sendSms(notification.phone, notification.message);
  const { error: updateError } = await db
    .from("cw_notification_logs")
    .update({
      delivery_status: result.ok ? "SENT" : "FAILED",
      sent_at: result.ok ? new Date().toISOString() : null,
      provider_ref: result.ok ? result.providerRef : null,
      error_message: result.ok ? null : result.error,
    })
    .eq("notification_id", log.notification_id);
  if (updateError) throw new Error(updateError.message);
  if (result.ok) tally.sent += 1;
  else tally.failed += 1;
}
