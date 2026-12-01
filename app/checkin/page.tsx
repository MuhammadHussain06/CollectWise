import { getCollectors, getTodaysFloors, loginCollector } from "../actions";
import { AutoRefresh } from "../components/auto-refresh";
import { AlertIcon } from "../components/icons";
import { CheckinClient } from "./checkin-client";
import { hasCollectorSession } from "@/lib/collector-auth";
import { getLang } from "@/lib/lang";
import { todayInMalaysia } from "@/lib/time";

export const dynamic = "force-dynamic";
// Check-ins wait out the undo window before texting residents.
export const maxDuration = 60;

export default async function CheckinPage({ searchParams }: { searchParams: Promise<{ pin?: string }> }) {
  const [{ lang, t }, hasSession, params] = await Promise.all([getLang(), hasCollectorSession(), searchParams]);

  if (!hasSession) {
    const message =
      params.pin === "invalid"
        ? t.wrongPin
        : params.pin === "limited"
          ? t.tooManyAttempts
          : params.pin === "required"
            ? t.pinRequired
            : null;
    return (
      <>
        <h1>{t.checkinTitle}</h1>
        <div className="panel login-panel">
          <h2>{t.pinTitle}</h2>
          <p className="muted">{t.pinHint}</p>
          {message ? (
            <p className="message error" role="alert">
              <AlertIcon />
              {message}
            </p>
          ) : null}
          <form action={loginCollector}>
            <label className="field">
              {t.pinLabel}
              <input
                name="pin"
                type="password"
                inputMode="numeric"
                autoComplete="off"
                maxLength={50}
                required
              />
            </label>
            <button type="submit" className="button">
              {t.continue}
            </button>
          </form>
        </div>
      </>
    );
  }

  const [collectors, floors] = await Promise.all([getCollectors(), getTodaysFloors()]);
  return (
    <>
      <AutoRefresh seconds={30} />
      <h1>{t.checkinTitle}</h1>
      <CheckinClient lang={lang} today={todayInMalaysia()} collectors={collectors} floors={floors} />
    </>
  );
}
