import {
  getActiveFloors,
  getCollectionSchedules,
  getDashboardSummary,
  getOpenReports,
  getReminderLeadMinutes,
  logoutDashboard,
  loginDashboard,
} from "../actions";
import {
  CollectionScheduleManager,
  ManualAlertForm,
  ReminderLeadForm,
  ResolveReportForm,
} from "./dashboard-controls";
import { hasDashboardSession } from "@/lib/dashboard-auth";
import { todayInMalaysia } from "@/lib/time";

export const dynamic = "force-dynamic";

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ login?: string; date?: string }>;
}) {
  const [isAuthenticated, params] = await Promise.all([hasDashboardSession(), searchParams]);
  if (!isAuthenticated) {
    return (
      <main>
        <h1>JMB dashboard</h1>
        {params.login === "invalid" ? <p role="alert">Incorrect dashboard password.</p> : null}
        <form action={loginDashboard}>
          <label>
            Dashboard password
            <input name="password" type="password" autoComplete="current-password" required />
          </label>
          <button type="submit">Sign in</button>
        </form>
      </main>
    );
  }

  const today = todayInMalaysia();
  const requestedDate = params.date ?? today;
  const parsedDate = new Date(`${requestedDate}T00:00:00Z`);
  const selectedDate =
    /^\d{4}-\d{2}-\d{2}$/.test(requestedDate) &&
    !Number.isNaN(parsedDate.getTime()) &&
    parsedDate.toISOString().slice(0, 10) === requestedDate
      ? requestedDate
      : today;
  const [summary, schedules, activeFloors, reports, reminderLeadMinutes] = await Promise.all([
    getDashboardSummary(),
    getCollectionSchedules(selectedDate),
    getActiveFloors(),
    getOpenReports(),
    getReminderLeadMinutes(),
  ]);
  return (
    <main>
      <h1>JMB dashboard</h1>
      <form action={logoutDashboard}>
        <button type="submit">Sign out</button>
      </form>
      <h2>Today</h2>
      <p>
        {summary.completed_today}/{summary.scheduled_today} floors collected · {summary.open_reports} open reports ·{" "}
        {summary.active_users} active users
      </p>
      <section>
        <h2>Automatic reminder timing</h2>
        <p>Reminders go out before each scheduled floor collection.</p>
        <ReminderLeadForm minutes={reminderLeadMinutes} />
      </section>
      <CollectionScheduleManager
        floors={activeFloors}
        date={selectedDate}
        today={today}
        schedules={schedules}
      />
      <ManualAlertForm floors={activeFloors} />
      <h2>Open missed-collection reports</h2>
      {reports.length ? (
        <ul>
          {reports.map((report) => (
            <li key={report.report_id}>
              Report {report.report_id} — {report.resident_name}
              {report.floor_label ? ` (${report.floor_label})` : ""} · {report.report_category}:{" "}
              {report.description || "No details"} (
              {report.report_status.toLowerCase()})
              <ResolveReportForm reportId={report.report_id} />
            </li>
          ))}
        </ul>
      ) : (
        <p>No open missed-collection reports.</p>
      )}
    </main>
  );
}
