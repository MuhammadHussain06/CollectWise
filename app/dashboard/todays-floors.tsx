import Link from "next/link";
import { CheckIcon, ClockIcon, CrossIcon } from "../components/icons";
import { ReopenCollectionButton } from "./dashboard-controls";
import { DICTS, fill, formatTime, type Lang } from "@/lib/i18n";
import type { FloorProgress } from "@/lib/types";

export function TodaysFloors({ lang, floors, manage }: { lang: Lang; floors: FloorProgress[]; manage: boolean }) {
  const t = DICTS[lang];
  return (
    <section className="panel" aria-labelledby="today-heading">
      <h2 id="today-heading">{t.todaysFloors}</h2>
      {floors.length ? (
        <table>
          <thead>
            <tr>
              <th scope="col">{t.floor}</th>
              <th scope="col">{t.time}</th>
              <th scope="col">{t.status}</th>
            </tr>
          </thead>
          <tbody>
            {floors.map((floor) => (
              <tr key={floor.schedule_id}>
                <td>{floor.floor_label}</td>
                <td>{formatTime(floor.start_time, lang)}</td>
                <td>
                  {floor.progress_status === "COMPLETED" ? (
                    <>
                      <span className="status done">
                        <CheckIcon />
                        {fill(t.collectedAt, { time: floor.checkin_time ? formatTime(floor.checkin_time, lang) : "" })}
                      </span>
                      {manage ? (
                        <ReopenCollectionButton lang={lang} scheduleId={floor.schedule_id} floor={floor.floor_label} />
                      ) : null}
                    </>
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
      {manage ? null : (
        <p className="panel-link">
          <Link href="/dashboard/collections">{t.manageCollections} →</Link>
        </p>
      )}
    </section>
  );
}
