import "server-only";
import { db } from "./db";
import { emptyTally, notifyOnce, type NotificationTally } from "./notify";
import { readSmsSettings } from "./reminder-settings";
import { collectedMessage } from "./sms-text";

// Matches the undo limit in cw_undo_checkin, so an undone check-in is never announced.
export const COLLECTED_NOTICE_DELAY_MS = 30_000;

type DueNotice = {
  log_id: number;
  schedule_id: number;
  user_id: number;
  phone_number: string;
  floor_number: number;
  checkin_time: string;
};

export async function sendCollectedNotices(logId?: number): Promise<NotificationTally | { disabled: true }> {
  if (!(await readSmsSettings()).collectedSmsEnabled) return { disabled: true };
  const { data, error } = await db.rpc("cw_collected_notices_due", { p_log_id: logId ?? null });
  if (error) throw new Error(error.message);

  const tally = emptyTally();
  for (const notice of (data ?? []) as DueNotice[]) {
    await notifyOnce(
      {
        userId: notice.user_id,
        scheduleId: notice.schedule_id,
        phone: notice.phone_number,
        message: collectedMessage(notice.floor_number, notice.checkin_time),
        type: "COLLECTION_DONE",
        idempotencyKey: `collection-done:${notice.log_id}:${notice.user_id}`,
      },
      tally,
    );
  }
  return tally;
}
