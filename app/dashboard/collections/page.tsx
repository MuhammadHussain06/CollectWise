import { getActiveFloors, getCollectionSchedules, getTodaysFloors } from "../../actions";
import { AutoRefresh } from "../../components/auto-refresh";
import { CollectionScheduleManager } from "../dashboard-controls";
import { TodaysFloors } from "../todays-floors";
import { getLang } from "@/lib/lang";
import { todayInMalaysia } from "@/lib/time";

export const dynamic = "force-dynamic";

function validDate(value: string | undefined, fallback: string): string {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return fallback;
  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value ? value : fallback;
}

export default async function CollectionsPage({ searchParams }: { searchParams: Promise<{ date?: string }> }) {
  const [{ lang }, params] = await Promise.all([getLang(), searchParams]);
  const today = todayInMalaysia();
  const selectedDate = validDate(params.date, today);
  const [todaysFloors, schedules, activeFloors] = await Promise.all([
    getTodaysFloors(),
    getCollectionSchedules(selectedDate),
    getActiveFloors(),
  ]);

  return (
    <>
      <AutoRefresh seconds={30} />
      <TodaysFloors lang={lang} floors={todaysFloors} manage />
      <CollectionScheduleManager lang={lang} floors={activeFloors} date={selectedDate} today={today} schedules={schedules} />
    </>
  );
}
