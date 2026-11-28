import { getCollectors, getTodaysFloors } from "../actions";
import { AutoRefresh } from "../components/auto-refresh";
import { CheckinClient } from "./checkin-client";
import { getLang } from "@/lib/lang";
import { todayInMalaysia } from "@/lib/time";

export const dynamic = "force-dynamic";

export default async function CheckinPage() {
  const [{ lang, t }, collectors, floors] = await Promise.all([getLang(), getCollectors(), getTodaysFloors()]);

  return (
    <>
      <AutoRefresh seconds={30} />
      <h1>{t.checkinTitle}</h1>
      <CheckinClient lang={lang} today={todayInMalaysia()} collectors={collectors} floors={floors} />
    </>
  );
}
