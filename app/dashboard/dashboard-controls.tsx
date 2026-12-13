"use client";

import { useActionState, useState } from "react";
import {
  cancelScheduleAction,
  clearDemoReportsAction,
  removePersonAction,
  reopenCollectionAction,
  resolveReportAction,
  savePersonAction,
  saveScheduleAction,
  sendManualAlertAction,
  updateSmsSettingsAction,
} from "../form-actions";
import { AlertIcon, CheckIcon } from "../components/icons";
import type { ActionResult } from "@/lib/errors";
import { DICTS, fill, formatDate, formatDateTime, formatTime, type Dict, type Lang } from "@/lib/i18n";
import type { ActiveFloor, CollectionSchedule, MissedReport, Person, SmsSettings } from "@/lib/types";

type Feedback = { kind: "success" | "error"; message: string } | null;

function toFeedback<T>(t: Dict, result: ActionResult<T>, success: (data: T) => string): Feedback {
  return result.ok ? { kind: "success", message: success(result.data) } : { kind: "error", message: t.errors[result.error] };
}

function FeedbackMessage({ feedback }: { feedback: Feedback }) {
  if (!feedback) return null;
  return (
    <p className={`message ${feedback.kind}`} role={feedback.kind === "error" ? "alert" : "status"}>
      {feedback.kind === "error" ? <AlertIcon /> : <CheckIcon />}
      {feedback.message}
    </p>
  );
}

function inputTime(value: string | null): string {
  if (!value) return "";
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kuala_Lumpur",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(new Date(value));
}

export function SmsSettingsForm({ lang, settings }: { lang: Lang; settings: SmsSettings }) {
  const t = DICTS[lang];
  const [feedback, formAction, pending] = useActionState(
    async (_previous: Feedback, formData: FormData) => toFeedback(t, await updateSmsSettingsAction(formData), () => t.saved),
    null,
  );

  return (
    <form action={formAction}>
      <label className="choice">
        <input name="reminders_enabled" type="checkbox" defaultChecked={settings.remindersEnabled} />
        {t.remindersEnabled}
      </label>
      <label className="field">
        {t.reminderLabel} ({t.minutes})
        <input
          name="reminder_lead_minutes"
          type="number"
          min={1}
          max={10080}
          defaultValue={settings.reminderLeadMinutes}
          required
        />
      </label>
      <label className="choice">
        <input name="collected_sms_enabled" type="checkbox" defaultChecked={settings.collectedSmsEnabled} />
        {t.collectedSmsEnabled}
      </label>
      <button type="submit" className="button" disabled={pending}>
        {pending ? t.saving : t.save}
      </button>
      <FeedbackMessage feedback={feedback} />
    </form>
  );
}

const MINUTES = ["00", "05", "10", "15", "20", "25", "30", "35", "40", "45", "50", "55"];

// Plain dropdowns instead of the phone's clock-dial picker; submits HH:MM (24-hour) like a time input.
function TimeSelect({
  lang,
  name,
  label,
  initial,
  required = false,
}: {
  lang: Lang;
  name: string;
  label: string;
  initial: string;
  required?: boolean;
}) {
  const t = DICTS[lang];
  const [h24, m] = initial ? initial.split(":").map(Number) : [NaN, 0];
  const [hour, setHour] = useState(Number.isNaN(h24) ? "" : String(h24 % 12 || 12));
  const [minute, setMinute] = useState(String(m).padStart(2, "0"));
  const [period, setPeriod] = useState(!Number.isNaN(h24) && h24 >= 12 ? "pm" : "am");
  const minutes = MINUTES.includes(minute) ? MINUTES : [...MINUTES, minute].sort();
  const value = hour
    ? `${String((Number(hour) % 12) + (period === "pm" ? 12 : 0)).padStart(2, "0")}:${minute}`
    : "";

  return (
    <fieldset className="field time-select">
      <legend>{label}</legend>
      <input type="hidden" name={name} value={value} />
      <div className="time-select-row">
        <label className="time-part">
          <span>{t.hour}</span>
          <select aria-label={`${label}: ${t.hour}`} value={hour} onChange={(e) => setHour(e.target.value)} required={required}>
            <option value="">{required ? t.hour : "–"}</option>
            {Array.from({ length: 12 }, (_, i) => String(i + 1)).map((h) => (
              <option key={h} value={h}>
                {h}
              </option>
            ))}
          </select>
        </label>
        <label className="time-part">
          <span>{t.minute}</span>
          <select aria-label={`${label}: ${t.minute}`} value={minute} onChange={(e) => setMinute(e.target.value)}>
            {minutes.map((mm) => (
              <option key={mm} value={mm}>
                {mm}
              </option>
            ))}
          </select>
        </label>
        <label className="time-part">
          <span>AM / PM</span>
          <select aria-label={`${label}: AM/PM`} value={period} onChange={(e) => setPeriod(e.target.value)}>
            <option value="am">AM</option>
            <option value="pm">PM</option>
          </select>
        </label>
      </div>
    </fieldset>
  );
}

function ScheduleForm({
  lang,
  floors,
  date,
  today,
  schedule,
}: {
  lang: Lang;
  floors: ActiveFloor[];
  date: string;
  today: string;
  schedule?: CollectionSchedule;
}) {
  const t = DICTS[lang];
  const [feedback, formAction, pending] = useActionState(
    async (_previous: Feedback, formData: FormData) => toFeedback(t, await saveScheduleAction(formData), () => t.saved),
    null,
  );
  const floorValue = floors.some((floor) => floor.floor_id === schedule?.floor_id) ? String(schedule?.floor_id) : "";

  return (
    <form action={formAction}>
      {schedule ? <input name="schedule_id" type="hidden" value={schedule.schedule_id} /> : null}
      <div className="form-grid">
        <label className="field">
          {t.floor}
          <select name="floor_id" defaultValue={floorValue} required>
            <option value="" disabled>
              {t.chooseFloor}
            </option>
            {floors.map((floor) => (
              <option key={floor.floor_id} value={floor.floor_id}>
                {floor.floor_label}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          {t.date}
          <input name="collection_date" type="date" min={today} defaultValue={schedule?.collection_date ?? date} required />
        </label>
        <TimeSelect lang={lang} name="start_time" label={t.startTime} initial={inputTime(schedule?.start_time ?? null)} required />
        <TimeSelect lang={lang} name="end_time" label={t.endTimeOptional} initial={inputTime(schedule?.end_time ?? null)} />
      </div>
      <label className="field">
        {t.notesOptional}
        <input name="notes" type="text" maxLength={1000} defaultValue={schedule?.notes ?? ""} />
      </label>
      <button type="submit" className="button" disabled={pending || floors.length === 0}>
        {pending ? t.saving : schedule ? t.save : t.addCollection}
      </button>
      <FeedbackMessage feedback={feedback} />
    </form>
  );
}

function CancelScheduleButton({ lang, scheduleId }: { lang: Lang; scheduleId: number }) {
  const t = DICTS[lang];
  const [feedback, formAction, pending] = useActionState(
    async () => toFeedback(t, await cancelScheduleAction(scheduleId), () => t.collectionCancelled),
    null,
  );

  return (
    <form
      action={formAction}
      onSubmit={(event) => {
        if (!window.confirm(t.confirmCancel)) event.preventDefault();
      }}
    >
      <button type="submit" className="button danger" disabled={pending}>
        {pending ? t.saving : t.cancelCollection}
      </button>
      <FeedbackMessage feedback={feedback} />
    </form>
  );
}

export function CollectionScheduleManager({
  lang,
  floors,
  date,
  today,
  schedules,
}: {
  lang: Lang;
  floors: ActiveFloor[];
  date: string;
  today: string;
  schedules: CollectionSchedule[];
}) {
  const t = DICTS[lang];
  const editable = date >= today;

  return (
    <section className="panel" aria-labelledby="schedule-heading">
      <h2 id="schedule-heading">{t.scheduleTitle}</h2>
      <p className="muted">{t.scheduleIntro}</p>
      <form method="get" action="/dashboard/collections" className="inline-form">
        <label className="field">
          {t.showDate}
          <input name="date" type="date" defaultValue={date} required />
        </label>
        <button type="submit" className="button secondary">
          {t.view}
        </button>
      </form>

      <h3 style={{ marginTop: "1.5rem" }}>{formatDate(date, lang)}</h3>
      {schedules.length ? (
        <ul className="item-list">
          {schedules.map((schedule) => (
            <li key={schedule.schedule_id}>
              <div className="item-head">
                <strong>
                  {schedule.floor.floor_label} · {formatTime(schedule.start_time, lang)}
                </strong>
                <span
                  className={`status ${
                    schedule.schedule_status === "COMPLETED"
                      ? "done"
                      : schedule.schedule_status === "CANCELLED"
                        ? "cancelled"
                        : "pending"
                  }`}
                >
                  {t.scheduleStatus[schedule.schedule_status]}
                </span>
              </div>
              {schedule.notes ? <p className="muted">{schedule.notes}</p> : null}
              {editable && schedule.schedule_status === "SCHEDULED" ? (
                <details>
                  <summary>{t.edit}</summary>
                  <ScheduleForm lang={lang} floors={floors} date={date} today={today} schedule={schedule} />
                  <div style={{ marginTop: "1rem" }}>
                    <CancelScheduleButton lang={lang} scheduleId={schedule.schedule_id} />
                  </div>
                </details>
              ) : null}
            </li>
          ))}
        </ul>
      ) : (
        <p className="muted">{t.noSlots}</p>
      )}

      <h3 style={{ marginTop: "1.5rem" }}>{t.addCollection}</h3>
      {!editable ? (
        <p className="muted">{t.pastDate}</p>
      ) : floors.length ? (
        <ScheduleForm lang={lang} floors={floors} date={date} today={today} />
      ) : (
        <p className="muted">{t.noActiveFloors}</p>
      )}
    </section>
  );
}

export function ManualAlertForm({ lang, floors }: { lang: Lang; floors: ActiveFloor[] }) {
  const t = DICTS[lang];
  const [feedback, formAction, pending] = useActionState(async (_previous: Feedback, formData: FormData) => {
    const result = await sendManualAlertAction(formData);
    if (result.ok && result.data.failed) {
      return { kind: "error" as const, message: fill(t.sendResult, result.data) };
    }
    return toFeedback(t, result, (data) => fill(t.sendResult, data));
  }, null);

  return (
    <section className="panel" aria-labelledby="sms-heading">
      <h2 id="sms-heading">{t.smsTitle}</h2>
      <p className="muted">{t.smsIntro}</p>
      <form
        action={formAction}
        onSubmit={(event) => {
          if (!window.confirm(t.confirmSend)) event.preventDefault();
        }}
      >
        <fieldset>
          <legend>{t.sendTo}</legend>
          <label className="choice">
            <input name="recipient_scope" type="radio" value="all" defaultChecked />
            {t.allResidents}
          </label>
          <label className="choice">
            <input name="recipient_scope" type="radio" value="floors" />
            {t.onlyTheseFloors}:
          </label>
          <div style={{ paddingLeft: "2rem" }}>
            {floors.map((floor) => (
              <label className="choice" key={floor.floor_id}>
                <input name="floor_ids" type="checkbox" value={floor.floor_id} />
                {floor.floor_label}
              </label>
            ))}
          </div>
        </fieldset>
        <label className="field">
          {t.message}
          <textarea name="message" rows={4} maxLength={1000} required />
        </label>
        <button type="submit" className="button" disabled={pending}>
          {pending ? t.sending : t.sendSms}
        </button>
        <FeedbackMessage feedback={feedback} />
      </form>
    </section>
  );
}

export function ReportsList({ lang, reports }: { lang: Lang; reports: MissedReport[] }) {
  const t = DICTS[lang];
  const [feedback, setFeedback] = useState<Feedback>(null);

  return (
    <>
      <FeedbackMessage feedback={feedback} />
      {reports.length ? (
        <ul className="item-list">
          {reports.map((report) => (
            <li key={report.report_id}>
              <div className="item-head">
                <h3>
                  {report.floor_label ?? t.floorUnknown} · {t.reportCategory[report.report_category]}
                </h3>
                <span>
                  {report.is_demo ? <span className="status demo-tag">{t.demoTag}</span> : null}{" "}
                  <span className="status pending">{t.reportStatus[report.report_status]}</span>
                </span>
              </div>
              <p className="muted">
                {fill(t.reportedBy, { name: report.resident_name })} ·{" "}
                {fill(t.reportedAt, { time: formatDateTime(report.reported_at, lang) })}
              </p>
              <p>{report.description || t.noDetails}</p>
              <ResolveReportForm lang={lang} reportId={report.report_id} onResult={setFeedback} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="muted">{t.noReports}</p>
      )}
    </>
  );
}

function ResolveReportForm({
  lang,
  reportId,
  onResult,
}: {
  lang: Lang;
  reportId: number;
  onResult: (feedback: Feedback) => void;
}) {
  const t = DICTS[lang];
  const [, formAction, pending] = useActionState(async (_previous: null, formData: FormData) => {
    const result = await resolveReportAction(reportId, String(formData.get("resolution_notes") ?? ""));
    onResult(toFeedback(t, result, () => t.resolved));
    return null;
  }, null);

  return (
    <form action={formAction} className="inline-form">
      <label className="field">
        {t.notesOptional}
        <input name="resolution_notes" type="text" maxLength={1000} />
      </label>
      <button type="submit" className="button" disabled={pending}>
        {pending ? t.saving : t.markResolved}
      </button>
    </form>
  );
}

export function ReopenCollectionButton({ lang, scheduleId, floor }: { lang: Lang; scheduleId: number; floor: string }) {
  const t = DICTS[lang];
  const [feedback, formAction, pending] = useActionState(
    async (): Promise<Feedback> => {
      const result = await reopenCollectionAction(scheduleId);
      return result.ok ? null : { kind: "error", message: t.errors[result.error] };
    },
    null,
  );

  return (
    <form
      action={formAction}
      onSubmit={(event) => {
        if (!window.confirm(fill(t.confirmNotCollected, { floor }))) event.preventDefault();
      }}
    >
      <button type="submit" className="link-button" disabled={pending}>
        {pending ? t.saving : t.markNotCollected}
      </button>
      <FeedbackMessage feedback={feedback} />
    </form>
  );
}

function PersonForm({
  lang,
  role,
  floors,
  person,
}: {
  lang: Lang;
  role: "resident" | "collector";
  floors: ActiveFloor[];
  person?: Person;
}) {
  const t = DICTS[lang];
  const [feedback, formAction, pending] = useActionState(
    async (_previous: Feedback, formData: FormData) => toFeedback(t, await savePersonAction(formData), () => t.saved),
    null,
  );
  const floorValue = floors.some((floor) => floor.floor_id === person?.floor_id) ? String(person?.floor_id) : "";

  return (
    <form action={formAction}>
      {person ? <input name="user_id" type="hidden" value={person.user_id} /> : null}
      <input name="role" type="hidden" value={role} />
      <div className="form-grid">
        <label className="field">
          {t.personName}
          <input name="full_name" type="text" maxLength={100} defaultValue={person?.full_name ?? ""} required />
        </label>
        <label className="field">
          {role === "resident" ? t.mobileNumber : t.mobileNumberOptional}
          <input
            name="phone_number"
            type="tel"
            inputMode="tel"
            placeholder="012-345 6789"
            maxLength={20}
            defaultValue={person?.phone_number ?? ""}
            required={role === "resident"}
          />
        </label>
        {role === "resident" ? (
          <label className="field">
            {t.floor}
            <select name="floor_id" defaultValue={floorValue} required>
              <option value="" disabled>
                {t.chooseFloor}
              </option>
              {floors.map((floor) => (
                <option key={floor.floor_id} value={floor.floor_id}>
                  {floor.floor_label}
                </option>
              ))}
            </select>
          </label>
        ) : null}
      </div>
      <button type="submit" className="button" disabled={pending}>
        {pending ? t.saving : person ? t.save : role === "resident" ? t.addResident : t.addCollector}
      </button>
      <FeedbackMessage feedback={feedback} />
    </form>
  );
}

function RemovePersonButton({ lang, person }: { lang: Lang; person: Person }) {
  const t = DICTS[lang];
  const [feedback, formAction, pending] = useActionState(async (): Promise<Feedback> => {
    const result = await removePersonAction(person.user_id);
    return result.ok ? null : { kind: "error", message: t.errors[result.error] };
  }, null);

  return (
    <form
      action={formAction}
      onSubmit={(event) => {
        if (!window.confirm(fill(t.confirmRemove, { name: person.full_name }))) event.preventDefault();
      }}
    >
      <button type="submit" className="button danger" disabled={pending}>
        {pending ? t.saving : t.remove}
      </button>
      <FeedbackMessage feedback={feedback} />
    </form>
  );
}

function PersonItem({ lang, person, floors }: { lang: Lang; person: Person; floors: ActiveFloor[] }) {
  const t = DICTS[lang];
  return (
    <li>
      <div className="item-head">
        <strong>{person.full_name}</strong>
        <span className="muted">{person.phone_number ?? t.noNumber}</span>
      </div>
      <details>
        <summary>{t.edit}</summary>
        <PersonForm
          key={`${person.full_name}|${person.phone_number}|${person.floor_id}`}
          lang={lang}
          role={person.role_id === 2 ? "collector" : "resident"}
          floors={floors}
          person={person}
        />
        <div style={{ marginTop: "1rem" }}>
          <RemovePersonButton lang={lang} person={person} />
        </div>
      </details>
    </li>
  );
}

export function PeopleManager({ lang, people, floors }: { lang: Lang; people: Person[]; floors: ActiveFloor[] }) {
  const t = DICTS[lang];
  const collectors = people.filter((person) => person.role_id === 2);
  const residents = people.filter((person) => person.role_id === 1);
  const unplaced = residents.filter((person) => !floors.some((floor) => floor.floor_id === person.floor_id));

  return (
    <section className="panel" aria-labelledby="people-heading">
      <h2 id="people-heading">{t.peopleTitle}</h2>
      <p className="muted">{t.peopleIntro}</p>

      <h3 style={{ marginTop: "1.5rem" }}>{t.collectorsTitle}</h3>
      {collectors.length ? (
        <ul className="item-list">
          {collectors.map((person) => (
            <PersonItem key={person.user_id} lang={lang} person={person} floors={floors} />
          ))}
        </ul>
      ) : (
        <p className="muted">{t.noCollectorsYet}</p>
      )}
      <details>
        <summary>{t.addCollector}</summary>
        <PersonForm lang={lang} role="collector" floors={floors} />
      </details>

      <h3 style={{ marginTop: "1.5rem" }}>{t.residentsByFloor}</h3>
      {floors.map((floor) => {
        const onFloor = residents.filter((person) => person.floor_id === floor.floor_id);
        return (
          <div key={floor.floor_id} style={{ marginTop: "1rem" }}>
            <h4>{floor.floor_label}</h4>
            {onFloor.length ? (
              <ul className="item-list">
                {onFloor.map((person) => (
                  <PersonItem key={person.user_id} lang={lang} person={person} floors={floors} />
                ))}
              </ul>
            ) : (
              <p className="muted">{t.noResidents}</p>
            )}
          </div>
        );
      })}
      {unplaced.length ? (
        <div style={{ marginTop: "1rem" }}>
          <h4>{t.chooseFloor}</h4>
          <ul className="item-list">
            {unplaced.map((person) => (
              <PersonItem key={person.user_id} lang={lang} person={person} floors={floors} />
            ))}
          </ul>
        </div>
      ) : null}
      <details style={{ marginTop: "1rem" }}>
        <summary>{t.addResident}</summary>
        <PersonForm lang={lang} role="resident" floors={floors} />
      </details>
    </section>
  );
}

export function ClearDemoReportsButton({ lang }: { lang: Lang }) {
  const t = DICTS[lang];
  const [feedback, formAction, pending] = useActionState(
    async (): Promise<Feedback> => toFeedback(t, await clearDemoReportsAction(), () => t.demoCleared),
    null,
  );

  return (
    <form
      action={formAction}
      onSubmit={(event) => {
        if (!window.confirm(t.confirmClearDemo)) event.preventDefault();
      }}
    >
      <button type="submit" className="button secondary" disabled={pending}>
        {pending ? t.saving : t.clearDemo}
      </button>
      <FeedbackMessage feedback={feedback} />
    </form>
  );
}
