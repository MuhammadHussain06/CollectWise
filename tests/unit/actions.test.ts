import { beforeEach, describe, expect, it, vi } from "vitest";

type Row = Record<string, unknown>;
type Result = { data: unknown; error: { message: string } | null };
type Filter = { column: string; value: unknown };

const fake = vi.hoisted(() => ({
  residents: [] as Row[],
  logs: [] as Row[],
  dbCalls: [] as string[],
  nextId: 1,
  requireDashboardSession: vi.fn(),
  requireCollectorSession: vi.fn(),
  rpc: vi.fn(),
  sendSms: vi.fn(),
}));

class ActionQuery implements PromiseLike<Result> {
  private operation: "select" | "insert" | "update" = "select";
  private row: Row = {};
  private filters: Filter[] = [];

  constructor(private readonly table: string) {}

  select(): this {
    return this;
  }

  eq(column: string, value: unknown): this {
    this.filters.push({ column, value });
    return this;
  }

  in(column: string, value: unknown): this {
    this.filters.push({ column, value });
    return this;
  }

  not(): this {
    return this;
  }

  neq(): this {
    return this;
  }

  insert(row: Row): this {
    this.operation = "insert";
    this.row = row;
    return this;
  }

  update(row: Row): this {
    this.operation = "update";
    this.row = row;
    return this;
  }

  single(): Promise<Result> {
    return Promise.resolve(this.execute());
  }

  then<TResult1 = Result, TResult2 = never>(
    onfulfilled?: ((value: Result) => TResult1 | PromiseLike<TResult1>) | null,
    onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null,
  ): PromiseLike<TResult1 | TResult2> {
    return Promise.resolve(this.execute()).then(onfulfilled, onrejected);
  }

  private execute(): Result {
    fake.dbCalls.push(`${this.table}:${this.operation}`);
    if (this.table === "cw_users" && this.operation === "select") {
      const floorFilter = this.filters.find(({ column }) => column === "floor_id")?.value;
      const floorIds = Array.isArray(floorFilter) ? floorFilter : null;
      const residents = fake.residents.filter(
        (resident) => !floorIds || floorIds.includes(resident.floor_id),
      );
      return { data: residents, error: null };
    }

    if (this.table === "cw_notification_logs" && this.operation === "insert") {
      const log = { ...this.row, notification_id: fake.nextId++ };
      fake.logs.push(log);
      return { data: log, error: null };
    }

    if (this.table === "cw_notification_logs" && this.operation === "update") {
      const notificationId = this.filters.find(({ column }) => column === "notification_id")?.value;
      const log = fake.logs.find((row) => row.notification_id === notificationId);
      if (log) Object.assign(log, this.row);
    }
    return { data: null, error: null };
  }
}

vi.mock("@/lib/db", () => ({
  db: {
    from: (table: string) => new ActionQuery(table),
    rpc: fake.rpc,
  },
}));
vi.mock("@/lib/dashboard-auth", () => ({
  clearDashboardSession: vi.fn(),
  requireDashboardSession: fake.requireDashboardSession,
  setDashboardSession: vi.fn(),
}));
vi.mock("@/lib/collector-auth", () => ({
  requireCollectorSession: fake.requireCollectorSession,
  setCollectorSession: vi.fn(),
}));
vi.mock("@/lib/sms", () => ({ sendSms: fake.sendSms }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));

const { checkIn, reopenCollection, saveCollectionSchedule, sendManualAlert, undoCheckIn } = await import("@/app/actions");

describe("server actions", () => {
  beforeEach(() => {
    fake.residents = [
      { user_id: 46, floor_id: 22, phone_number: "+60123456777" },
      { user_id: 61, floor_id: 21, phone_number: "+60123456788" },
    ];
    fake.logs = [];
    fake.dbCalls = [];
    fake.nextId = 1;
    fake.requireDashboardSession.mockReset().mockResolvedValue(undefined);
    fake.requireCollectorSession.mockReset().mockResolvedValue(undefined);
    fake.rpc.mockReset().mockResolvedValue({ error: null });
    fake.sendSms
      .mockReset()
      .mockResolvedValueOnce({ ok: true, providerRef: "batch-1" })
      .mockResolvedValueOnce({ ok: false, error: "provider unavailable" });
  });

  it("uses the database check-in function and surfaces its errors", async () => {
    fake.rpc.mockResolvedValueOnce({ error: { message: "schedule closed" } });

    await expect(checkIn(7, 43)).rejects.toThrow("schedule closed");
    expect(fake.rpc).toHaveBeenCalledWith("cw_collector_checkin", {
      p_schedule_id: 7,
      p_collector_id: 43,
      p_remarks: null,
    });
  });

  it("returns the new check-in ID so it can be undone", async () => {
    fake.rpc.mockResolvedValueOnce({ data: 91, error: null });

    await expect(checkIn(7, 43)).resolves.toBe(91);
  });

  it("undoes a check-in through the database function", async () => {
    await undoCheckIn(91, 43);

    expect(fake.rpc).toHaveBeenCalledWith("cw_undo_checkin", { p_log_id: 91, p_collector_id: 43 });
  });

  it("rejects an invalid check-in ID without calling the database", async () => {
    await expect(undoCheckIn(0, 43)).rejects.toThrow("Choose a valid check-in.");
    expect(fake.rpc).not.toHaveBeenCalled();
  });

  it("does not check in without a collector session", async () => {
    fake.requireCollectorSession.mockRejectedValueOnce(new Error("NEXT_REDIRECT"));

    await expect(checkIn(7, 43)).rejects.toThrow("NEXT_REDIRECT");
    expect(fake.rpc).not.toHaveBeenCalled();
  });

  it("lets the JMB reopen a collected floor", async () => {
    await reopenCollection(7);

    expect(fake.requireDashboardSession).toHaveBeenCalled();
    expect(fake.rpc).toHaveBeenCalledWith("cw_reopen_collection", { p_schedule_id: 7 });
  });

  it("does not reopen a floor without a dashboard session", async () => {
    fake.requireDashboardSession.mockRejectedValueOnce(new Error("NEXT_REDIRECT"));

    await expect(reopenCollection(7)).rejects.toThrow("NEXT_REDIRECT");
    expect(fake.rpc).not.toHaveBeenCalled();
  });

  it("sends a manual SMS only to the selected floors and records each outcome", async () => {
    const formData = new FormData();
    formData.set("message", "Collection moved to 7pm");
    formData.set("recipient_scope", "floors");
    formData.append("floor_ids", "22");

    await expect(sendManualAlert(formData)).resolves.toEqual({ sent: 1, failed: 0 });
    expect(fake.logs).toHaveLength(1);
    expect(fake.logs[0]).toMatchObject({
      user_id: 46,
      recipient_phone: "+60123456777",
      notification_type: "MANUAL_ALERT",
      delivery_status: "SENT",
      provider_ref: "batch-1",
    });
    expect(fake.sendSms).toHaveBeenCalledTimes(1);
  });

  it("reports both successful and failed sends for an all-resident alert", async () => {
    const formData = new FormData();
    formData.set("message", "Collection moved to 7pm");
    formData.set("recipient_scope", "all");

    await expect(sendManualAlert(formData)).resolves.toEqual({ sent: 1, failed: 1 });
    expect(fake.logs.map((log) => log.delivery_status)).toEqual(["SENT", "FAILED"]);
    expect(fake.logs[1]).toMatchObject({ error_message: "provider unavailable" });
  });

  it("does not read or write admin data without a dashboard session", async () => {
    fake.requireDashboardSession.mockRejectedValueOnce(new Error("not authorized"));
    const formData = new FormData();
    formData.set("message", "Alert");
    formData.set("recipient_scope", "all");

    await expect(sendManualAlert(formData)).rejects.toThrow("not authorized");
    expect(fake.dbCalls).toEqual([]);
    expect(fake.sendSms).not.toHaveBeenCalled();
  });

  it("rejects invalid collection dates before writing a schedule", async () => {
    const formData = new FormData();
    formData.set("floor_id", "22");
    formData.set("collection_date", "2026-99-99");
    formData.set("start_time", "17:00");

    await expect(saveCollectionSchedule(formData)).rejects.toThrow("Choose a valid collection date.");
    expect(fake.dbCalls).toEqual([]);
  });
});
