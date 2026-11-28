import { getCollectors, getTodaysFloors } from "../actions";

export const dynamic = "force-dynamic";

export default async function CheckinPage() {
  const [collectors, floors] = await Promise.all([getCollectors(), getTodaysFloors()]);

  return (
    <main>
      <h1>Collector check-in</h1>
      <p>{collectors.length} active collectors · {floors.length} floor collections today</p>
      {collectors.length ? <p>Collectors: {collectors.map((collector) => collector.full_name).join(", ")}</p> : null}
      {!floors.length ? (
        <p>No floors are scheduled for collection today.</p>
      ) : (
        <ul>
          {floors.map((floor) => (
            <li key={floor.schedule_id}>
              {floor.floor_label} — {floor.progress_status.toLowerCase()}
              {floor.checkin_time
                ? ` at ${new Intl.DateTimeFormat("en-MY", {
                    timeZone: "Asia/Kuala_Lumpur",
                    hour: "numeric",
                    minute: "2-digit",
                  }).format(new Date(floor.checkin_time))}`
                : ""}
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
