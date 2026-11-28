"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useSyncExternalStore, useTransition } from "react";
import { checkInAction, undoCheckInAction } from "../form-actions";
import { CheckIcon, ClockIcon, CrossIcon } from "../components/icons";
import { DICTS, fill, formatDate, formatTime, type Lang } from "@/lib/i18n";
import type { Collector, FloorProgress } from "@/lib/types";

const COLLECTOR_KEY = "cw-collector";
const UNDO_SECONDS = 10;

type Toast =
  | { kind: "done"; floor: string; scheduleId: number; logId: number; secondsLeft: number }
  | { kind: "info" | "error"; text: string };

const collectorListeners = new Set<() => void>();
let memoryCollector: number | null = null;

function readSavedCollector(): number | null {
  try {
    const value = Number(window.localStorage.getItem(COLLECTOR_KEY));
    return Number.isSafeInteger(value) && value > 0 ? value : null;
  } catch {
    return null;
  }
}

function saveCollector(id: number | null) {
  try {
    if (id === null) window.localStorage.removeItem(COLLECTOR_KEY);
    else window.localStorage.setItem(COLLECTOR_KEY, String(id));
  } catch {
    // Storage can be unavailable (private mode); the choice then lasts until the page reloads.
    memoryCollector = id;
  }
  collectorListeners.forEach((listener) => listener());
}

function subscribeCollector(listener: () => void) {
  collectorListeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    collectorListeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

export function CheckinClient({
  lang,
  today,
  collectors,
  floors,
}: {
  lang: Lang;
  today: string;
  collectors: Collector[];
  floors: FloorProgress[];
}) {
  const t = DICTS[lang];
  const router = useRouter();
  const [, startTransition] = useTransition();
  const collectorId = useSyncExternalStore(
    subscribeCollector,
    () => readSavedCollector() ?? memoryCollector,
    () => null,
  );
  const [busyScheduleId, setBusyScheduleId] = useState<number | null>(null);
  const [justDone, setJustDone] = useState<Record<number, string>>({});
  const [toast, setToast] = useState<Toast | null>(null);

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(
      () =>
        setToast((current) => {
          if (!current || current.kind !== "done" || current.secondsLeft <= 1) return null;
          return { ...current, secondsLeft: current.secondsLeft - 1 };
        }),
      toast.kind === "done" ? 1000 : 5000,
    );
    return () => window.clearTimeout(id);
  }, [toast]);

  function refresh() {
    startTransition(() => router.refresh());
  }

  function chooseCollector(id: number | null) {
    saveCollector(id);
    setToast(null);
  }

  async function markCollected(floor: FloorProgress) {
    if (!collectorId || busyScheduleId) return;
    setBusyScheduleId(floor.schedule_id);
    const result = await checkInAction(floor.schedule_id, collectorId);
    setBusyScheduleId(null);
    if (!result.ok) {
      setToast({ kind: "error", text: t.errors[result.error] });
      refresh();
      return;
    }
    setJustDone((current) => ({ ...current, [floor.schedule_id]: new Date().toISOString() }));
    setToast({
      kind: "done",
      floor: floor.floor_label,
      scheduleId: floor.schedule_id,
      logId: result.data,
      secondsLeft: UNDO_SECONDS,
    });
    refresh();
  }

  async function undo() {
    if (toast?.kind !== "done" || !collectorId) return;
    const { floor, scheduleId, logId } = toast;
    setToast(null);
    const result = await undoCheckInAction(logId, collectorId);
    if (!result.ok) {
      setToast({ kind: "error", text: t.errors[result.error] });
      return;
    }
    setJustDone((current) => {
      const next = { ...current };
      delete next[scheduleId];
      return next;
    });
    setToast({ kind: "info", text: fill(t.undone, { floor }) });
    refresh();
  }

  if (!collectors.length) return <p className="notice">{t.noCollectors}</p>;

  const collector = collectors.find((item) => item.user_id === collectorId);
  if (!collector) {
    return (
      <>
        <h2>{t.whoAreYou}</h2>
        <p className="lead">{t.tapYourName}</p>
        <ul className="name-list">
          {collectors.map((item) => (
            <li key={item.user_id}>
              <button type="button" className="button secondary" onClick={() => chooseCollector(item.user_id)}>
                {item.full_name}
              </button>
            </li>
          ))}
        </ul>
      </>
    );
  }

  const rows = floors.map((floor) => {
    const doneAt = floor.checkin_time ?? justDone[floor.schedule_id] ?? null;
    const state = floor.progress_status === "CANCELLED" ? "cancelled" : doneAt ? "done" : "pending";
    return { floor, doneAt, state };
  });
  const active = rows.filter((row) => row.state !== "cancelled");
  const doneCount = active.filter((row) => row.state === "done").length;

  return (
    <>
      <p>
        <strong>{collector.full_name}</strong> ·{" "}
        <button type="button" className="link-button" onClick={() => chooseCollector(null)}>
          {t.changeName}
        </button>
      </p>
      <p className="muted">
        {t.todayIs}: {formatDate(today, lang)}
      </p>

      {!rows.length ? (
        <p className="notice">{t.noFloorsToday}</p>
      ) : (
        <>
          <p className="progress-line">{fill(t.progress, { done: doneCount, total: active.length })}</p>
          <p>{t.tapFloor}</p>
          <ul className="floor-grid">
            {rows.map(({ floor, doneAt, state }) => (
              <li key={floor.schedule_id}>
                <button
                  type="button"
                  className={`floor-tile ${state}`}
                  disabled={state !== "pending" || busyScheduleId !== null}
                  aria-busy={busyScheduleId === floor.schedule_id}
                  onClick={() => markCollected(floor)}
                >
                  {state === "done" ? <CheckIcon /> : state === "cancelled" ? <CrossIcon /> : <ClockIcon />}
                  <span>
                    <span className="floor-name">{floor.floor_label}</span>
                    <span className="floor-state">
                      {busyScheduleId === floor.schedule_id
                        ? t.saving
                        : state === "done" && doneAt
                          ? fill(t.collectedAt, { time: formatTime(doneAt, lang) })
                          : state === "cancelled"
                            ? t.cancelled
                            : t.notYet}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}

      <div aria-live="polite">
        {toast ? (
          <div className={`toast ${toast.kind === "error" ? "error" : ""}`} role={toast.kind === "error" ? "alert" : "status"}>
            <span>{toast.kind === "done" ? fill(t.markedCollected, { floor: toast.floor }) : toast.text}</span>
            {toast.kind === "done" ? (
              <button type="button" className="button" onClick={undo}>
                {fill(t.undoSeconds, { seconds: toast.secondsLeft })}
              </button>
            ) : null}
          </div>
        ) : null}
      </div>
    </>
  );
}
