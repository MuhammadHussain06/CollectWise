// The pilot runs on Malaysian time, while Vercel and Supabase run in UTC.
export function todayInMalaysia(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kuala_Lumpur" }).format(new Date());
}

export function tomorrowInMalaysia(): string {
  const [year, month, day] = todayInMalaysia().split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day + 1)).toISOString().slice(0, 10);
}

export function datesInMalaysiaBetween(start: Date, end: Date): string[] {
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || start > end) {
    throw new Error("Date range must be valid and ordered.");
  }
  const formatDate = (date: Date) =>
    new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kuala_Lumpur" }).format(date);
  const [year, month, day] = formatDate(start).split("-").map(Number);
  const lastDate = formatDate(end);
  const dates: string[] = [];
  for (let cursor = new Date(Date.UTC(year, month - 1, day)); cursor.toISOString().slice(0, 10) <= lastDate; ) {
    dates.push(cursor.toISOString().slice(0, 10));
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  return dates;
}
