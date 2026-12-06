import { logoutDashboard } from "../actions";
import { DashboardNav } from "./dashboard-nav";
import { hasDashboardSession } from "@/lib/dashboard-auth";
import { formatDate } from "@/lib/i18n";
import { getLang } from "@/lib/lang";
import { todayInMalaysia } from "@/lib/time";

// Signed-out visitors only see the sign-in form rendered by the overview page.
export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const [{ lang, t }, signedIn] = await Promise.all([getLang(), hasDashboardSession()]);
  if (!signedIn) return children;

  return (
    <>
      <div className="dashboard-top">
        <div>
          <h1>{t.dashboardTitle}</h1>
          <p className="muted">{formatDate(todayInMalaysia(), lang)}</p>
        </div>
        <form action={logoutDashboard}>
          <button type="submit" className="button secondary">
            {t.signOut}
          </button>
        </form>
      </div>
      <DashboardNav
        label={t.dashboardSections}
        links={[
          { href: "/dashboard", text: t.navOverview },
          { href: "/dashboard/collections", text: t.navCollections },
          { href: "/dashboard/people", text: t.navPeople },
          { href: "/dashboard/sms", text: t.navSms },
        ]}
      />
      {children}
    </>
  );
}
