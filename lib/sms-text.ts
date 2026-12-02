const TIME_ZONE = "Asia/Kuala_Lumpur";
const MALAY_MONTHS = ["Jan", "Feb", "Mac", "Apr", "Mei", "Jun", "Jul", "Ogo", "Sep", "Okt", "Nov", "Dis"];
const ENGLISH_MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function malaysiaParts(iso: string) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: TIME_ZONE,
    hourCycle: "h23",
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).formatToParts(new Date(iso));
  const get = (type: string) => Number(parts.find((part) => part.type === type)?.value);
  return { day: get("day"), month: get("month") - 1, hour: get("hour"), minute: get("minute") };
}

function clock(hour: number, minute: number): string {
  return `${hour % 12 || 12}:${String(minute).padStart(2, "0")}`;
}

function malayPeriod(hour: number): string {
  if (hour < 12) return "pagi";
  if (hour < 14) return "tengah hari";
  if (hour < 19) return "petang";
  return "malam";
}

export function malayTime(iso: string): string {
  const { hour, minute } = malaysiaParts(iso);
  return `${clock(hour, minute)} ${malayPeriod(hour)}`;
}

export function englishTime(iso: string): string {
  const { hour, minute } = malaysiaParts(iso);
  return `${clock(hour, minute)} ${hour < 12 ? "am" : "pm"}`;
}

// Kept within 160 GSM characters for every floor and time, so it sends as a single SMS.
export function collectedMessage(floorNumber: number, checkinTime: string): string {
  return [
    "CollectWise:",
    `Sampah Tingkat ${floorNumber} dikutip pada ${malayTime(checkinTime)}. Tidak dikutip? Balas SMS ini.`,
    `Floor ${floorNumber} collected at ${englishTime(checkinTime)}. Not collected? Reply to this SMS.`,
  ].join("\n");
}

export function reminderMessage(floorNumber: number, startTime: string): string {
  const { day, month } = malaysiaParts(startTime);
  return [
    "CollectWise:",
    `Sampah Tingkat ${floorNumber} akan dikutip pada ${malayTime(startTime)}, ${day} ${MALAY_MONTHS[month]}. Sila letak sampah di tempat sampah tingkat.`,
    `Floor ${floorNumber} garbage will be collected at ${englishTime(startTime)}, ${day} ${ENGLISH_MONTHS[month]}. Please put it at the floor bin point.`,
  ].join("\n");
}
