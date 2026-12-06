"use server";

import { unstable_rethrow } from "next/navigation";
import {
  cancelCollectionSchedule,
  clearDemoReports,
  checkIn,
  removePerson,
  reopenCollection,
  resolveReport,
  savePerson,
  saveCollectionSchedule,
  sendManualAlert,
  submitDemoReply,
  undoCheckIn,
  updateSmsSettings,
} from "./actions";
import { toUserError, type ActionResult } from "@/lib/errors";

// Next.js hides thrown error messages in production, so client forms call these wrappers,
// which return a known message instead of throwing.
async function run<T>(name: string, action: () => Promise<T>): Promise<ActionResult<T>> {
  try {
    return { ok: true, data: await action() };
  } catch (error) {
    unstable_rethrow(error);
    const userError = toUserError(error);
    if (userError === "GENERIC") console.error(`${name} failed:`, error);
    return { ok: false, error: userError };
  }
}

export async function checkInAction(scheduleId: number, collectorId: number) {
  return run("checkIn", () => checkIn(scheduleId, collectorId));
}

export async function undoCheckInAction(logId: number, collectorId: number) {
  return run("undoCheckIn", () => undoCheckIn(logId, collectorId));
}

export async function saveScheduleAction(formData: FormData) {
  return run("saveCollectionSchedule", () => saveCollectionSchedule(formData));
}

export async function cancelScheduleAction(scheduleId: number) {
  return run("cancelCollectionSchedule", () => cancelCollectionSchedule(scheduleId));
}

export async function updateSmsSettingsAction(formData: FormData) {
  return run("updateSmsSettings", () => updateSmsSettings(formData));
}

export async function sendManualAlertAction(formData: FormData) {
  return run("sendManualAlert", () => sendManualAlert(formData));
}

export async function resolveReportAction(reportId: number, notes: string) {
  return run("resolveReport", () => resolveReport(reportId, notes));
}

export async function reopenCollectionAction(scheduleId: number) {
  return run("reopenCollection", () => reopenCollection(scheduleId));
}

export async function savePersonAction(formData: FormData) {
  return run("savePerson", () => savePerson(formData));
}

export async function removePersonAction(userId: number) {
  return run("removePerson", () => removePerson(userId));
}

export async function submitDemoReplyAction(text: string) {
  return run("submitDemoReply", () => submitDemoReply(text));
}

export async function clearDemoReportsAction() {
  return run("clearDemoReports", () => clearDemoReports());
}
