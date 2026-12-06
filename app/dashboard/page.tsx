import { getDashboardSummary, getOpenReports, getTodaysFloors, loginDashboard } from "../actions";
import { AutoRefresh } from "../components/auto-refresh";
import { AlertIcon } from "../components/icons";
import { ClearDemoReportsButton, ReportsList } from "./dashboard-controls";
import { TodaysFloors } from "./todays-floors";
import { hasDashboardSession } from "@/lib/dashboard-auth";
import { getLang } from "@/lib/lang";

export const dynamic = "force-dynamic";

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ login?: string }>;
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

  const [summary, todaysFloors, reports] = await Promise.all([getDashboardSummary(), getTodaysFloors(), getOpenReports()]);

  return (
    <>
      <AutoRefresh seconds={30} />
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

      <section className="panel" aria-labelledby="reports-heading">
        <h2 id="reports-heading">{t.reportsTitle}</h2>
        <ReportsList lang={lang} reports={reports} />
        {reports.some((report) => report.is_demo) ? <ClearDemoReportsButton lang={lang} /> : null}
      </section>

      <TodaysFloors lang={lang} floors={todaysFloors} manage={false} />
    </>
  );
}
