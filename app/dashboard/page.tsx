import {
  getActiveFloors,
  getCollectionSchedules,
  getDashboardSummary,
  getOpenReports,
  getReminderLeadMinutes,
  getTodaysFloors,
  loginDashboard,
  logoutDashboard,
} from "../actions";
import { AutoRefresh } from "../components/auto-refresh";
import { AlertIcon, CheckIcon, ClockIcon, CrossIcon } from "../components/icons";
import { CollectionScheduleManager, ManualAlertForm, ReminderLeadForm, ResolveReportForm } from "./dashboard-controls";
import { hasDashboardSession } from "@/lib/dashboard-auth";
import { fill, formatDate, formatDateTime, formatTime } from "@/lib/i18n";
import { getLang } from "@/lib/lang";
import { todayInMalaysia } from "@/lib/time";

export const dynamic = "force-dynamic";

function validDate(value: string | undefined, fallback: string): string {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return fallback;
  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value ? value : fallback;
}

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ login?: string; date?: string }>;
}) {
  const [{ lang, t }, isAuthenticated, params] = await Promise.all([getLang(), hasDashboardSession(), searchParams]);

  if (!isAuthenticated) {
    const loginMessage =
      params.login === "invalid"
        ? t.wrongPassword
        : params.login === "limited"
          ? t.tooManyAttempts
          : params.login === "required"
            ? t.sessionExpired
            : null;
    return (
      <>
        <h1>{t.dashboardTitle}</h1>
        <div className="panel login-panel">
          <h2>{t.signInTitle}</h2>
          <p className="muted">{t.signInHint}</p>
          {loginMessage ? (
            <p className="message error" role="alert">
              <AlertIcon />
              {loginMessage}
            </p>
          ) : null}
          <form action={loginDashboard}>
            <label className="field">
              {t.passwordLabel}
              <input name="password" type="password" autoComplete="current-password" maxLength={200} required />
            </label>
            <button type="submit" className="button">
              {t.signIn}
            </button>
          </form>
        </div>
      </>
    );
  }

  const today = todayInMalaysia();
  const selectedDate = validDate(params.date, today);
  const [summary, todaysFloors, schedules, activeFloors, reports, reminderLeadMinutes] = await Promise.all([
    getDashboardSummary(),
    getTodaysFloors(),
    getCollectionSchedules(selectedDate),
    getActiveFloors(),
    getOpenReports(),
    getReminderLeadMinutes(),
  ]);

  return (
    <>
      <AutoRefresh seconds={30} />
      <div className="dashboard-top">
        <div>
          <h1>{t.dashboardTitle}</h1>
          <p className="muted">{formatDate(today, lang)}</p>
        </div>
        <form action={logoutDashboard}>
          <button type="submit" className="button secondary">
            {t.signOut}
          </button>
        </form>
      </div>

      <div className="stats">
        <div className="stat">
          <div className="value">
            {summary.completed_today} <span className="muted">{t.of}</span> {summary.scheduled_today}
          </div>
          <div className="label">{t.floorsCollectedToday}</div>
        </div>
        <div className={`stat ${summary.open_reports ? "alert" : ""}`}>
          <div className="value">{summary.open_reports}</div>
          <div className="label">{t.openReports}</div>
        </div>
        <div className="stat">
          <div className="value">{summary.active_users}</div>
          <div className="label">{t.activeUsers}</div>
        </div>
      </div>

      <section className="panel" aria-labelledby="today-heading">
        <h2 id="today-heading">{t.todaysFloors}</h2>
        {todaysFloors.length ? (
          <table>
            <thead>
              <tr>
                <th scope="col">{t.floor}</th>
                <th scope="col">{t.time}</th>
                <th scope="col">{t.status}</th>
              </tr>
            </thead>
            <tbody>
              {todaysFloors.map((floor) => (
                <tr key={floor.schedule_id}>
                  <td>{floor.floor_label}</td>
                  <td>{formatTime(floor.start_time, lang)}</td>
                  <td>
                    {floor.progress_status === "COMPLETED" ? (
                      <span className="status done">
                        <CheckIcon />
                        {fill(t.collectedAt, { time: floor.checkin_time ? formatTime(floor.checkin_time, lang) : "" })}
                      </span>
                    ) : floor.progress_status === "CANCELLED" ? (
                      <span className="status cancelled">
                        <CrossIcon />
                        {t.cancelled}
                      </span>
                    ) : (
                      <span className="status pending">
                        <ClockIcon />
                        {t.notYet}
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="muted">{t.noScheduleToday}</p>
        )}
      </section>

      <section className="panel" aria-labelledby="reports-heading">
        <h2 id="reports-heading">{t.reportsTitle}</h2>
        {reports.length ? (
          <ul className="item-list">
            {reports.map((report) => (
              <li key={report.report_id}>
                <div className="item-head">
                  <h3>
                    {report.floor_label ?? t.floorUnknown} · {t.reportCategory[report.report_category]}
                  </h3>
                  <span className="status pending">{t.reportStatus[report.report_status]}</span>
                </div>
                <p className="muted">
                  {fill(t.reportedBy, { name: report.resident_name })} ·{" "}
                  {fill(t.reportedAt, { time: formatDateTime(report.reported_at, lang) })}
                </p>
                <p>{report.description || t.noDetails}</p>
                <ResolveReportForm lang={lang} reportId={report.report_id} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="muted">{t.noReports}</p>
        )}
      </section>

      <CollectionScheduleManager
        lang={lang}
        floors={activeFloors}
        date={selectedDate}
        today={today}
        schedules={schedules}
      />
      <ManualAlertForm lang={lang} floors={activeFloors} />

      <section className="panel" aria-labelledby="reminder-heading">
        <h2 id="reminder-heading">{t.reminderTitle}</h2>
        <ReminderLeadForm lang={lang} minutes={reminderLeadMinutes} />
      </section>
    </>
  );
}
