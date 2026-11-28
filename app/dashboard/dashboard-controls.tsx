"use client";

import { useActionState } from "react";
import {
  cancelCollectionSchedule,
  resolveReport,
  saveCollectionSchedule,
  sendManualAlert,
  updateReminderLeadMinutes,
} from "../actions";
import type { ActiveFloor, CollectionSchedule } from "@/lib/types";

type Feedback = { kind: "success" | "error"; message: string } | null;

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "The request could not be completed.";
}

function FeedbackMessage({ feedback }: { feedback: Feedback }) {
  if (!feedback) return null;
  return <p role={feedback.kind === "error" ? "alert" : "status"}>{feedback.message}</p>;
}

function localTime(value: string | null): string {
  if (!value) return "";
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kuala_Lumpur",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(new Date(value));
}

export function ReminderLeadForm({ minutes }: { minutes: number }) {
  const [feedback, formAction, pending] = useActionState(
    async (_previous: Feedback, formData: FormData): Promise<Feedback> => {
      try {
        await updateReminderLeadMinutes(formData);
        return { kind: "success", message: "Reminder timing saved." };
      } catch (error) {
        return { kind: "error", message: errorMessage(error) };
      }
    },
    null,
  );

  return (
    <form action={formAction} className="dashboard-form">
      <label>
        Send reminder this many minutes before collection
        <input
          name="reminder_lead_minutes"
          type="number"
          min={1}
          max={10080}
          defaultValue={minutes}
          required
        />
      </label>
      <button type="submit" disabled={pending}>
        {pending ? "Saving…" : "Save reminder timing"}
      </button>
      <FeedbackMessage feedback={feedback} />
    </form>
  );
}

function ScheduleForm({
  floors,
  date,
  today,
  schedule,
}: {
  floors: ActiveFloor[];
  date: string;
  today: string;
  schedule?: CollectionSchedule;
}) {
  const [feedback, formAction, pending] = useActionState(
    async (_previous: Feedback, formData: FormData): Promise<Feedback> => {
      try {
        await saveCollectionSchedule(formData);
        return { kind: "success", message: "Collection schedule saved." };
      } catch (error) {
        return { kind: "error", message: errorMessage(error) };
      }
    },
    null,
  );
  const scheduleDate = schedule?.collection_date ?? date;
  const floorValue = floors.some((floor) => floor.floor_id === schedule?.floor_id) ? String(schedule?.floor_id) : "";

  return (
    <form action={formAction} className="dashboard-form schedule-form">
      {schedule ? <input name="schedule_id" type="hidden" value={schedule.schedule_id} /> : null}
      <label>
        Floor
        <select name="floor_id" defaultValue={floorValue} required>
          <option value="" disabled>
            Choose a floor
          </option>
          {floors.map((floor) => (
            <option key={floor.floor_id} value={floor.floor_id}>
              {floor.floor_label}
            </option>
          ))}
        </select>
      </label>
      <label>
        Collection date
        <input name="collection_date" type="date" min={today} defaultValue={scheduleDate} required />
      </label>
      <label>
        Starts (Malaysia time)
        <input name="start_time" type="time" defaultValue={schedule ? localTime(schedule.start_time) : ""} required />
      </label>
      <label>
        Ends (optional)
        <input name="end_time" type="time" defaultValue={schedule ? localTime(schedule.end_time) : ""} />
      </label>
      <label className="wide-field">
        Notes (optional)
        <input name="notes" type="text" maxLength={1000} defaultValue={schedule?.notes ?? ""} />
      </label>
      <button type="submit" disabled={pending || floors.length === 0}>
        {pending ? "Saving…" : schedule ? "Save changes" : "Add collection slot"}
      </button>
      <FeedbackMessage feedback={feedback} />
    </form>
  );
}

function CancelScheduleForm({ scheduleId }: { scheduleId: number }) {
  const [feedback, formAction, pending] = useActionState(
    async (): Promise<Feedback> => {
      try {
        await cancelCollectionSchedule(scheduleId);
        return { kind: "success", message: "Collection slot cancelled." };
      } catch (error) {
        return { kind: "error", message: errorMessage(error) };
      }
    },
    null,
  );

  return (
    <form
      action={formAction}
      onSubmit={(event) => {
        if (!window.confirm("Cancel this collection slot?")) event.preventDefault();
      }}
    >
      <button type="submit" disabled={pending}>
        {pending ? "Cancelling…" : "Cancel slot"}
      </button>
      <FeedbackMessage feedback={feedback} />
    </form>
  );
}

export function CollectionScheduleManager({
  floors,
  date,
  today,
  schedules,
}: {
  floors: ActiveFloor[];
  date: string;
  today: string;
  schedules: CollectionSchedule[];
}) {
  return (
    <section>
      <h2>Collection schedule</h2>
      <p>Set a date and time for each floor. Residents are reminded automatically based on the global timing below.</p>
      <form method="get" action="/dashboard" className="dashboard-form date-filter">
        <label>
          Show schedules for
          <input name="date" type="date" defaultValue={date} required />
        </label>
        <button type="submit">View date</button>
      </form>
      <h3>Add collection slot</h3>
      {date < today ? (
        <p>Collection slots cannot be added or changed for a past date.</p>
      ) : floors.length ? (
        <ScheduleForm floors={floors} date={date} today={today} />
      ) : (
        <p>No active floors are available to schedule.</p>
      )}
      <h3>Scheduled slots</h3>
      {schedules.length ? (
        <ul className="schedule-list">
          {schedules.map((schedule) => (
            <li key={schedule.schedule_id}>
              <p>
                <strong>{schedule.floor.floor_label}</strong> · {localTime(schedule.start_time)} (
                {schedule.schedule_status.toLowerCase()})
              </p>
              {schedule.schedule_status === "SCHEDULED" && schedule.collection_date >= today ? (
                <>
                  <ScheduleForm floors={floors} date={date} today={today} schedule={schedule} />
                  <CancelScheduleForm scheduleId={schedule.schedule_id} />
                </>
              ) : null}
            </li>
          ))}
        </ul>
      ) : (
        <p>No collection slots are scheduled for this date.</p>
      )}
    </section>
  );
}

export function ManualAlertForm({ floors }: { floors: ActiveFloor[] }) {
  const [feedback, formAction, pending] = useActionState(
    async (_previous: Feedback, formData: FormData): Promise<Feedback> => {
      try {
        const result = await sendManualAlert(formData);
        return {
          kind: result.failed ? "error" : "success",
          message: `SMS send complete: ${result.sent} sent, ${result.failed} failed.`,
        };
      } catch (error) {
        return { kind: "error", message: errorMessage(error) };
      }
    },
    null,
  );

  return (
    <section>
      <h2>Send a manual SMS</h2>
      <p>Send an event update or urgent alert now. This uses your Textbee SMS quota.</p>
      <form
        action={formAction}
        className="dashboard-form"
        onSubmit={(event) => {
          if (!window.confirm("Send this SMS to the selected recipients now?")) event.preventDefault();
        }}
      >
        <fieldset>
          <legend>Recipients</legend>
          <label className="inline-field">
            <input name="recipient_scope" type="radio" value="all" defaultChecked />
            All active residents
          </label>
          <label className="inline-field">
            <input name="recipient_scope" type="radio" value="floors" />
            Selected floors
          </label>
          <div className="floor-checkboxes">
            {floors.map((floor) => (
              <label className="inline-field" key={floor.floor_id}>
                <input name="floor_ids" type="checkbox" value={floor.floor_id} />
                {floor.floor_label}
              </label>
            ))}
          </div>
        </fieldset>
        <label>
          Message
          <textarea name="message" rows={4} maxLength={1000} required />
        </label>
        <button type="submit" disabled={pending}>
          {pending ? "Sending…" : "Send SMS"}
        </button>
        <FeedbackMessage feedback={feedback} />
      </form>
    </section>
  );
}

export function ResolveReportForm({ reportId }: { reportId: number }) {
  const [feedback, formAction, pending] = useActionState(
    async (_previous: Feedback, formData: FormData): Promise<Feedback> => {
      try {
        await resolveReport(reportId, String(formData.get("resolution_notes") ?? ""));
        return { kind: "success", message: "Report marked resolved." };
      } catch (error) {
        return { kind: "error", message: errorMessage(error) };
      }
    },
    null,
  );

  return (
    <form action={formAction} className="dashboard-form">
      <label>
        Resolution notes (optional)
        <input name="resolution_notes" type="text" maxLength={1000} />
      </label>
      <button type="submit" disabled={pending}>
        {pending ? "Saving…" : "Mark resolved"}
      </button>
      <FeedbackMessage feedback={feedback} />
    </form>
  );
}
