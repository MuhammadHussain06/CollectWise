"use server";

import { createHash, randomUUID, timingSafeEqual } from "node:crypto";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { COLLECTED_NOTICE_DELAY_MS, sendCollectedNotices } from "@/lib/collected-notices";
import { requireCollectorSession, setCollectorSession } from "@/lib/collector-auth";
import { clearDashboardSession, requireDashboardSession, setDashboardSession } from "@/lib/dashboard-auth";
import { db } from "@/lib/db";
import { clearLoginFailures, isLoginBlocked, recordLoginFailure } from "@/lib/login-limit";
import { readSmsSettings, validateReminderLeadMinutes } from "@/lib/reminder-settings";
import { normalizePhone } from "@/lib/sms";
import { sendSms } from "@/lib/sms";
import { todayInMalaysia } from "@/lib/time";
import type {
  ActiveFloor,
  CollectionSchedule,
  Collector,
  DashboardSummary,
  FloorProgress,
  MissedReport,
  Person,
  SmsSettings,
} from "@/lib/types";

const RESIDENT_ROLE_ID = 1;
const COLLECTOR_ROLE_ID = 2;
const MAX_SMS_LENGTH = 1000;

function throwOnError(error: { message: string } | null): void {
  if (error) throw new Error(error.message);
}

function positiveInteger(value: FormDataEntryValue | null, label: string): number {
  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed) || parsed < 1) throw new Error(`${label} must be a positive integer.`);
  return parsed;
}

function parseIsoDate(value: string): string {
  const parsed = new Date(`${value}T00:00:00Z`);
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(value) ||
    Number.isNaN(parsed.getTime()) ||
    parsed.toISOString().slice(0, 10) !== value
  ) {
    throw new Error("Choose a valid collection date.");
  }
  if (value < todayInMalaysia()) throw new Error("Collection date cannot be in the past.");
  return value;
}

function toMalaysiaDateTime(date: string, time: string): string {
  if (!/^\d{2}:\d{2}$/.test(time)) throw new Error("Choose a valid collection time.");
  const value = new Date(`${date}T${time}:00+08:00`);
  if (Number.isNaN(value.getTime())) throw new Error("Choose a valid collection time.");
  return value.toISOString();
}

function secureStringEquals(input: string, expected: string): boolean {
  const inputHash = createHash("sha256").update(input).digest();
  const expectedHash = createHash("sha256").update(expected).digest();
  return timingSafeEqual(inputHash, expectedHash);
}

export async function getCollectors(): Promise<Collector[]> {
  const { data, error } = await db
    .from("cw_users")
    .select("user_id, full_name")
    .eq("role_id", COLLECTOR_ROLE_ID)
    .eq("account_status", "ACTIVE")
    .order("full_name");
  throwOnError(error);
  return data ?? [];
}

export async function getTodaysFloors(): Promise<FloorProgress[]> {
  const { data, error } = await db
    .from("cw_v_floor_progress")
    .select("*")
    .eq("collection_date", todayInMalaysia())
    .order("floor_number")
    .order("start_time");
  throwOnError(error);
  return data ?? [];
}

export async function checkIn(scheduleId: number, collectorId: number): Promise<number> {
  await requireCollectorSession();
  if (!Number.isSafeInteger(scheduleId) || scheduleId < 1) throw new Error("Choose a valid floor collection.");
  if (!Number.isSafeInteger(collectorId) || collectorId < 1) throw new Error("Choose a valid collector.");
  const { data, error } = await db.rpc("cw_collector_checkin", {
    p_schedule_id: scheduleId,
    p_collector_id: collectorId,
    p_remarks: null,
  });
  throwOnError(error);
  const logId = data as number;
  // The cron job retries anything this misses.
  after(async () => {
    await new Promise((resolve) => setTimeout(resolve, COLLECTED_NOTICE_DELAY_MS));
    await sendCollectedNotices(logId).catch((err) => console.error("collected notice failed", err));
  });
  revalidatePath("/checkin");
  revalidatePath("/dashboard", "layout");
  return logId;
}

export async function undoCheckIn(logId: number, collectorId: number): Promise<void> {
  await requireCollectorSession();
  if (!Number.isSafeInteger(logId) || logId < 1) throw new Error("Choose a valid check-in.");
  if (!Number.isSafeInteger(collectorId) || collectorId < 1) throw new Error("Choose a valid collector.");
  const { error } = await db.rpc("cw_undo_checkin", { p_log_id: logId, p_collector_id: collectorId });
  throwOnError(error);
  revalidatePath("/checkin");
  revalidatePath("/dashboard", "layout");
}

export async function reopenCollection(scheduleId: number): Promise<void> {
  await requireDashboardSession();
  if (!Number.isSafeInteger(scheduleId) || scheduleId < 1) throw new Error("Choose a valid schedule.");
  const { error } = await db.rpc("cw_reopen_collection", { p_schedule_id: scheduleId });
  throwOnError(error);
  revalidatePath("/checkin");
  revalidatePath("/dashboard", "layout");
}

export async function getDashboardSummary(): Promise<DashboardSummary> {
  await requireDashboardSession();
  const { data, error } = await db.from("cw_v_dashboard_summary").select("*").single();
  throwOnError(error);
  if (!data) throw new Error("Dashboard summary is unavailable.");
  return data;
}

export async function getOpenReports(): Promise<MissedReport[]> {
  await requireDashboardSession();
  const { data, error } = await db
    .from("cw_missed_reports")
    .select(
      "report_id, resident_id, floor_id, schedule_id, report_category, description, report_status, reported_at, resolved_at, resolution_notes, is_demo",
    )
    .in("report_status", ["PENDING", "IN_PROGRESS"])
    .order("reported_at", { ascending: false });
  throwOnError(error);
  if (!data?.length) return [];

  const residentIds = [...new Set(data.map((report) => report.resident_id))];
  const floorIds = [...new Set(data.flatMap((report) => (report.floor_id === null ? [] : [report.floor_id])))];
  const { data: residents, error: residentsError } = await db
    .from("cw_users")
    .select("user_id, full_name")
    .in("user_id", residentIds);
  throwOnError(residentsError);

  let floors: { floor_id: number; floor_label: string }[] = [];
  if (floorIds.length) {
    const { data: floorRows, error: floorsError } = await db
      .from("cw_floors")
      .select("floor_id, floor_label")
      .in("floor_id", floorIds);
    throwOnError(floorsError);
    floors = floorRows ?? [];
  }

  const residentById = new Map((residents ?? []).map((resident) => [resident.user_id, resident.full_name]));
  const floorById = new Map(floors.map((floor) => [floor.floor_id, floor.floor_label]));
  return data.map((report) => {
    const residentName = residentById.get(report.resident_id);
    if (!residentName) throw new Error(`Resident ${report.resident_id} for report ${report.report_id} was not found.`);
    const floorLabel = report.floor_id === null ? null : floorById.get(report.floor_id);
    if (report.floor_id !== null && !floorLabel) {
      throw new Error(`Floor ${report.floor_id} for report ${report.report_id} was not found.`);
    }
    return { ...report, resident_name: residentName, floor_label: floorLabel ?? null };
  });
}

export async function resolveReport(reportId: number, notes?: string): Promise<void> {
  await requireDashboardSession();
  if (!Number.isSafeInteger(reportId) || reportId < 1) throw new Error("Choose a valid report.");
  const resolutionNotes = notes?.trim() || null;
  if (resolutionNotes && resolutionNotes.length > 1000) throw new Error("Resolution notes are too long.");
  const { error } = await db.rpc("cw_update_report_status", {
    p_report_id: reportId,
    p_new_status: "RESOLVED",
    p_user_id: null,
    p_notes: resolutionNotes,
  });
  throwOnError(error);
  revalidatePath("/dashboard", "layout");
}

export async function loginDashboard(formData: FormData): Promise<void> {
  const expected = process.env.DASHBOARD_PASSWORD;
  if (!expected) throw new Error("DASHBOARD_PASSWORD is not configured.");
  const caller = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (isLoginBlocked(caller)) redirect("/dashboard?login=limited");
  const provided = String(formData.get("password") ?? "").slice(0, 200);
  if (!secureStringEquals(provided, expected)) {
    recordLoginFailure(caller);
    await new Promise((resolve) => setTimeout(resolve, 1000));
    redirect("/dashboard?login=invalid");
  }
  clearLoginFailures(caller);
  await setDashboardSession();
  redirect("/dashboard");
}

export async function loginCollector(formData: FormData): Promise<void> {
  const expected = process.env.COLLECTOR_PIN;
  if (!expected) throw new Error("COLLECTOR_PIN is not configured.");
  const caller = `collector:${(await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown"}`;
  if (isLoginBlocked(caller)) redirect("/checkin?pin=limited");
  const provided = String(formData.get("pin") ?? "").trim().slice(0, 50);
  if (!secureStringEquals(provided, expected)) {
    recordLoginFailure(caller);
    await new Promise((resolve) => setTimeout(resolve, 1000));
    redirect("/checkin?pin=invalid");
  }
  clearLoginFailures(caller);
  await setCollectorSession();
  redirect("/checkin");
}

export async function logoutDashboard(): Promise<void> {
  await clearDashboardSession();
  redirect("/dashboard");
}

export async function getCollectionSchedules(date = todayInMalaysia()): Promise<CollectionSchedule[]> {
  await requireDashboardSession();
  const parsedDate = new Date(`${date}T00:00:00Z`);
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
    Number.isNaN(parsedDate.getTime()) ||
    parsedDate.toISOString().slice(0, 10) !== date
  ) {
    throw new Error("Choose a valid collection date.");
  }
  const { data, error } = await db
    .from("cw_collection_schedules")
    .select("schedule_id, floor_id, collection_date, start_time, end_time, schedule_status, notes")
    .eq("collection_date", date)
    .order("start_time");
  throwOnError(error);
  if (!data?.length) return [];

  const floorIds = [...new Set(data.map((schedule) => schedule.floor_id))];
  const { data: floors, error: floorError } = await db
    .from("cw_floors")
    .select("floor_id, floor_number, floor_label")
    .in("floor_id", floorIds);
  throwOnError(floorError);
  const floorById = new Map((floors ?? []).map((floor) => [floor.floor_id, floor]));
  return data.map((schedule) => {
    const floor = floorById.get(schedule.floor_id);
    if (!floor) throw new Error(`Floor ${schedule.floor_id} for schedule ${schedule.schedule_id} was not found.`);
    return { ...schedule, floor };
  });
}

export async function getActiveFloors(): Promise<ActiveFloor[]> {
  await requireDashboardSession();
  const { data, error } = await db
    .from("cw_floors")
    .select("floor_id, floor_number, floor_label")
    .eq("is_active", true)
    .order("floor_number");
  throwOnError(error);
  return data ?? [];
}

export async function saveCollectionSchedule(formData: FormData): Promise<void> {
  await requireDashboardSession();
  const scheduleIdValue = String(formData.get("schedule_id") ?? "").trim();
  const scheduleId = scheduleIdValue ? positiveInteger(scheduleIdValue, "Schedule") : null;
  const floorId = positiveInteger(formData.get("floor_id"), "Floor");
  const collectionDate = parseIsoDate(String(formData.get("collection_date") ?? ""));
  const startTime = toMalaysiaDateTime(collectionDate, String(formData.get("start_time") ?? ""));
  const endTimeInput = String(formData.get("end_time") ?? "").trim();
  const endTime = endTimeInput ? toMalaysiaDateTime(collectionDate, endTimeInput) : null;
  if (endTime && endTime < startTime) throw new Error("Collection end time must follow the start time.");
  const notes = String(formData.get("notes") ?? "").trim() || null;
  if (notes && notes.length > 1000) throw new Error("Schedule notes are too long.");
  const { data: floor, error: floorError } = await db
    .from("cw_floors")
    .select("floor_id")
    .eq("floor_id", floorId)
    .eq("is_active", true)
    .maybeSingle();
  throwOnError(floorError);
  if (!floor) throw new Error("Choose an active floor.");

  const values = {
    floor_id: floorId,
    collection_date: collectionDate,
    start_time: startTime,
    end_time: endTime,
    notes,
  };
  if (scheduleId) {
    const { data, error } = await db
      .from("cw_collection_schedules")
      .update(values)
      .eq("schedule_id", scheduleId)
      .eq("schedule_status", "SCHEDULED")
      .select("schedule_id")
      .maybeSingle();
    throwOnError(error);
    if (!data) throw new Error("Only scheduled collections can be changed.");
  } else {
    const { error } = await db.from("cw_collection_schedules").insert(values);
    throwOnError(error);
  }
  revalidatePath("/dashboard", "layout");
  revalidatePath("/checkin");
}

export async function cancelCollectionSchedule(scheduleId: number): Promise<void> {
  await requireDashboardSession();
  if (!Number.isSafeInteger(scheduleId) || scheduleId < 1) throw new Error("Choose a valid schedule.");
  const { data, error } = await db
    .from("cw_collection_schedules")
    .update({ schedule_status: "CANCELLED", updated_at: new Date().toISOString() })
    .eq("schedule_id", scheduleId)
    .eq("schedule_status", "SCHEDULED")
    .select("schedule_id")
    .maybeSingle();
  throwOnError(error);
  if (!data) throw new Error("Only scheduled collections can be cancelled.");
  revalidatePath("/dashboard", "layout");
  revalidatePath("/checkin");
}

export async function getSmsSettings(): Promise<SmsSettings> {
  await requireDashboardSession();
  return readSmsSettings();
}

export async function updateSmsSettings(formData: FormData): Promise<void> {
  await requireDashboardSession();
  const minutes = validateReminderLeadMinutes(Number(formData.get("reminder_lead_minutes")));
  const { error } = await db.from("cw_app_settings").upsert(
    {
      singleton: true,
      reminder_lead_minutes: minutes,
      reminders_enabled: formData.get("reminders_enabled") === "on",
      collected_sms_enabled: formData.get("collected_sms_enabled") === "on",
      updated_at: new Date().toISOString(),
    },
    { onConflict: "singleton" },
  );
  throwOnError(error);
  revalidatePath("/dashboard", "layout");
}

export async function getPeople(): Promise<Person[]> {
  await requireDashboardSession();
  const { data, error } = await db
    .from("cw_users")
    .select("user_id, full_name, phone_number, role_id, floor_id")
    .in("role_id", [RESIDENT_ROLE_ID, COLLECTOR_ROLE_ID])
    .eq("account_status", "ACTIVE")
    .order("full_name");
  throwOnError(error);
  return (data ?? []) as Person[];
}

async function personFields(formData: FormData, roleId: number) {
  const fullName = String(formData.get("full_name") ?? "").trim();
  if (!fullName) throw new Error("Enter a name.");
  if (fullName.length > 100) throw new Error("Names must be 100 characters or fewer.");

  const rawPhone = String(formData.get("phone_number") ?? "").trim();
  let phone: string | null = null;
  if (rawPhone) {
    phone = normalizePhone(rawPhone);
    if (!/^\+601\d{8,9}$/.test(phone)) throw new Error("Enter a Malaysian mobile number, like 012-345 6789.");
  } else if (roleId === RESIDENT_ROLE_ID) {
    throw new Error("Residents need a mobile number.");
  }

  let floorId: number | null = null;
  if (roleId === RESIDENT_ROLE_ID) {
    floorId = Number(formData.get("floor_id"));
    if (!Number.isSafeInteger(floorId) || floorId < 1) throw new Error("Choose an active floor.");
    const { data: floor, error } = await db
      .from("cw_floors")
      .select("floor_id")
      .eq("floor_id", floorId)
      .eq("is_active", true)
      .maybeSingle();
    throwOnError(error);
    if (!floor) throw new Error("Choose an active floor.");
  }

  return { full_name: fullName, phone_number: phone, floor_id: floorId };
}

function throwOnPersonError(error: { code?: string; message: string } | null): void {
  if (error?.code === "23505") throw new Error("This phone number is already registered.");
  throwOnError(error);
}

// Adds a person when user_id is empty, otherwise edits that resident or collector.
export async function savePerson(formData: FormData): Promise<void> {
  await requireDashboardSession();
  const userId = formData.get("user_id") ? Number(formData.get("user_id")) : null;

  if (userId === null) {
    const roleId = formData.get("role") === "collector" ? COLLECTOR_ROLE_ID : RESIDENT_ROLE_ID;
    const fields = await personFields(formData, roleId);
    const { error } = await db.from("cw_users").insert({ ...fields, role_id: roleId, account_status: "ACTIVE" });
    throwOnPersonError(error);
  } else {
    if (!Number.isSafeInteger(userId) || userId < 1) throw new Error("This person is no longer listed.");
    const { data: person, error: readError } = await db
      .from("cw_users")
      .select("role_id")
      .eq("user_id", userId)
      .in("role_id", [RESIDENT_ROLE_ID, COLLECTOR_ROLE_ID])
      .eq("account_status", "ACTIVE")
      .maybeSingle();
    throwOnError(readError);
    if (!person) throw new Error("This person is no longer listed.");
    const fields = await personFields(formData, person.role_id);
    const { error } = await db
      .from("cw_users")
      .update({ ...fields, updated_at: new Date().toISOString() })
      .eq("user_id", userId);
    throwOnPersonError(error);
  }
  revalidatePath("/dashboard", "layout");
  revalidatePath("/checkin");
}

// Kept as an inactive record so past check-ins and reports still show who they belong to.
// The number is cleared so it stops receiving SMS and can be registered again.
export async function removePerson(userId: number): Promise<void> {
  await requireDashboardSession();
  if (!Number.isSafeInteger(userId) || userId < 1) throw new Error("This person is no longer listed.");
  const { data, error } = await db
    .from("cw_users")
    .update({ account_status: "INACTIVE", phone_number: null, email: null, updated_at: new Date().toISOString() })
    .eq("user_id", userId)
    .in("role_id", [RESIDENT_ROLE_ID, COLLECTOR_ROLE_ID])
    .eq("account_status", "ACTIVE")
    .select("user_id")
    .maybeSingle();
  throwOnError(error);
  if (!data) throw new Error("This person is no longer listed.");
  revalidatePath("/dashboard", "layout");
  revalidatePath("/checkin");
}

export async function sendManualAlert(formData: FormData): Promise<{ sent: number; failed: number }> {
  await requireDashboardSession();
  const message = String(formData.get("message") ?? "").trim();
  if (!message) throw new Error("Enter a message to send.");
  if (message.length > MAX_SMS_LENGTH) throw new Error(`Messages must be ${MAX_SMS_LENGTH} characters or fewer.`);

  const scope = String(formData.get("recipient_scope") ?? "");
  const floorIds = [...new Set(formData.getAll("floor_ids").map((value) => positiveInteger(value, "Floor")))];
  if (scope !== "all" && scope !== "floors") throw new Error("Choose all residents or selected floors.");
  if (scope === "floors" && floorIds.length === 0) throw new Error("Choose at least one floor.");

  let residentsQuery = db
    .from("cw_users")
    .select("user_id, phone_number")
    .eq("role_id", RESIDENT_ROLE_ID)
    .eq("account_status", "ACTIVE")
    .not("phone_number", "is", null)
    .neq("phone_number", "");
  if (scope === "floors") residentsQuery = residentsQuery.in("floor_id", floorIds);
  const { data: residents, error: residentsError } = await residentsQuery;
  throwOnError(residentsError);
  if (!residents?.length) throw new Error("No active residents with phone numbers match that audience.");

  let sent = 0;
  let failed = 0;
  for (const resident of residents) {
    const { data: log, error: insertError } = await db
      .from("cw_notification_logs")
      .insert({
        user_id: resident.user_id,
        message_text: message,
        recipient_phone: resident.phone_number,
        notification_type: "MANUAL_ALERT",
        delivery_status: "QUEUED",
        idempotency_key: `manual:${randomUUID()}`,
      })
      .select("notification_id")
      .single();
    throwOnError(insertError);
    if (!log) throw new Error("Could not create the SMS notification log.");

    const result = await sendSms(resident.phone_number, message);
    const { error: updateError } = await db
      .from("cw_notification_logs")
      .update({
        delivery_status: result.ok ? "SENT" : "FAILED",
        sent_at: result.ok ? new Date().toISOString() : null,
        provider_ref: result.ok ? result.providerRef : null,
        error_message: result.ok ? null : result.error,
      })
      .eq("notification_id", log.notification_id);
    throwOnError(updateError);
    if (result.ok) sent += 1;
    else failed += 1;
  }

  revalidatePath("/dashboard", "layout");
  return { sent, failed };
}

const DEMO_RESIDENT = "demo-visitor";
const DEMO_DAILY_LIMIT = 200;

export async function getDemoFloor(): Promise<{ floor_id: number; floor_number: number } | null> {
  const { data, error } = await db
    .from("cw_floors")
    .select("floor_id, floor_number")
    .eq("is_active", true)
    .order("floor_number")
    .limit(1)
    .maybeSingle();
  throwOnError(error);
  return data;
}

// Public: anyone who scans the poster QR can send one, so it is length-limited, rate-limited
// per visitor and capped per day.
export async function submitDemoReply(text: string): Promise<void> {
  const reply = String(text ?? "").trim();
  if (!reply) throw new Error("Type a reply first.");
  if (reply.length > 160) throw new Error("Replies must be 160 characters or fewer.");

  const caller = `demo:${(await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown"}`;
  if (isLoginBlocked(caller)) throw new Error("Too many tries. Wait a minute and try again.");
  recordLoginFailure(caller);

  const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const { count, error: countError } = await db
    .from("cw_missed_reports")
    .select("report_id", { count: "exact", head: true })
    .eq("is_demo", true)
    .gte("reported_at", since);
  throwOnError(countError);
  if ((count ?? 0) >= DEMO_DAILY_LIMIT) throw new Error("The demo is full for today.");

  const { data: visitor, error: visitorError } = await db
    .from("cw_users")
    .select("user_id")
    .eq("apex_username", DEMO_RESIDENT)
    .maybeSingle();
  throwOnError(visitorError);
  if (!visitor) throw new Error("Demo resident is missing.");

  const floor = await getDemoFloor();
  const { error } = await db.from("cw_missed_reports").insert({
    resident_id: visitor.user_id,
    floor_id: floor?.floor_id ?? null,
    description: reply,
    is_demo: true,
  });
  throwOnError(error);
  revalidatePath("/dashboard", "layout");
}

export async function clearDemoReports(): Promise<void> {
  await requireDashboardSession();
  const { error } = await db.from("cw_missed_reports").delete().eq("is_demo", true);
  throwOnError(error);
  revalidatePath("/dashboard", "layout");
}
