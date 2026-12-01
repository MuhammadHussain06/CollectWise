import { beforeEach, describe, expect, it, vi } from "vitest";

type Row = Record<string, unknown>;
type Result = { data: unknown; error: { message: string } | null };
type Filter = { column: string; value: unknown };

const fake = vi.hoisted(() => ({
  setting: { reminder_lead_minutes: 60, reminders_enabled: true, collected_sms_enabled: true } as Row,
  due: [] as Row[],
  schedules: [] as Row[],
  residents: [] as Row[],
  notifications: new Map<string, Row>(),
  notificationKeys: new Map<number, string>(),
  nextId: 1,
  sendSms: vi.fn(),
}));

class QueryBuilder implements PromiseLike<Result> {
  private operation: "select" | "upsert" | "update" = "select";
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

  gte(): this {
    return this;
  }

  lte(): this {
    return this;
  }

  not(): this {
    return this;
  }

  neq(): this {
    return this;
  }

  order(): this {
    return this;
  }

  upsert(row: Row): this {
    this.operation = "upsert";
    this.row = row;
    return this;
  }

  update(row: Row): this {
    this.operation = "update";
    this.row = row;
    return this;
  }

  maybeSingle(): Promise<Result> {
    return Promise.resolve(this.execute());
  }

  then<TResult1 = Result, TResult2 = never>(
    onfulfilled?: ((value: Result) => TResult1 | PromiseLike<TResult1>) | null,
    onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null,
  ): PromiseLike<TResult1 | TResult2> {
    return Promise.resolve(this.execute()).then(onfulfilled, onrejected);
  }

  private execute(): Result {
    if (this.table === "cw_app_settings") return { data: fake.setting, error: null };
    if (this.table === "cw_collection_schedules") return { data: fake.schedules, error: null };
    if (this.table === "cw_users") return { data: fake.residents, error: null };
    if (this.table !== "cw_notification_logs") return { data: null, error: null };

    if (this.operation === "upsert") {
      const key = String(this.row.idempotency_key);
      if (fake.notifications.has(key)) return { data: null, error: null };
      const row = { ...this.row, notification_id: fake.nextId++ };
      fake.notifications.set(key, row);
      fake.notificationKeys.set(Number(row.notification_id), key);
      return { data: row, error: null };
    }

    if (this.operation === "update") {
      const notificationId = Number(this.filters.find(({ column }) => column === "notification_id")?.value);
      const key = fake.notificationKeys.get(notificationId);
      if (key) Object.assign(fake.notifications.get(key)!, this.row);
    }
    return { data: null, error: null };
  }
}

vi.mock("@/lib/db", () => ({
  db: {
    from: (table: string) => new QueryBuilder(table),
    rpc: () => Promise.resolve({ data: fake.due, error: null }),
  },
}));
vi.mock("@/lib/sms", () => ({ sendSms: fake.sendSms }));

const { GET } = await import("@/app/api/cron/alerts/route");

function request(secret = "cron-secret") {
  return new Request("http://localhost/api/cron/alerts", {
    headers: { authorization: `Bearer ${secret}` },
  });
}

describe("GET /api/cron/alerts", () => {
  beforeEach(() => {
    vi.stubEnv("CRON_SECRET", "cron-secret");
    vi.useFakeTimers({ now: new Date("2026-11-28T12:00:00.000Z"), toFake: ["Date"] });
    fake.setting = { reminder_lead_minutes: 60, reminders_enabled: true, collected_sms_enabled: true };
    fake.due = [];
    fake.schedules = [
      {
        schedule_id: 7,
        floor_id: 22,
        collection_date: "2026-11-28",
        start_time: "2026-11-28T13:00:00.000Z",
        floor: { floor_number: 3 },
      },
    ];
    fake.residents = [
      { user_id: 46, phone_number: "+60123456777" },
      { user_id: 61, phone_number: "+60123456788" },
    ];
    fake.notifications.clear();
    fake.notificationKeys.clear();
    fake.nextId = 1;
    fake.sendSms.mockReset().mockResolvedValue({ ok: true, providerRef: "batch-1" });
  });

  it("requires the configured bearer secret", async () => {
    expect((await GET(request("wrong"))).status).toBe(401);
    expect(fake.sendSms).not.toHaveBeenCalled();

    vi.stubEnv("CRON_SECRET", "");
    expect((await GET(request())).status).toBe(503);
  });

  it("sends a bilingual reminder once per resident and skips on retry", async () => {
    const first = await GET(request());
    expect(first.status).toBe(200);
    expect((await first.json()).reminders).toMatchObject({ schedules: 1, sent: 2, failed: 0, skipped: 0 });
    expect(fake.sendSms).toHaveBeenCalledTimes(2);
    expect(fake.sendSms.mock.calls[0][1]).toContain("Sampah Tingkat 3 akan dikutip pada 9:00 malam, 28 Nov.");
    expect([...fake.notifications.keys()]).toEqual(["collection-reminder:7:46", "collection-reminder:7:61"]);

    const retry = await GET(request());
    expect((await retry.json()).reminders).toMatchObject({ sent: 0, skipped: 2 });
    expect(fake.sendSms).toHaveBeenCalledTimes(2);
  });

  it("records Textbee failures", async () => {
    fake.sendSms.mockResolvedValue({ ok: false, error: "provider unavailable" });

    const response = await GET(request());

    expect((await response.json()).reminders).toMatchObject({ sent: 0, failed: 2 });
    expect([...fake.notifications.values()].map((row) => row.delivery_status)).toEqual(["FAILED", "FAILED"]);
  });

  it("sends due collected SMS once", async () => {
    fake.schedules = [];
    fake.due = [
      {
        log_id: 5,
        schedule_id: 7,
        user_id: 46,
        phone_number: "+60123456777",
        floor_number: 3,
        checkin_time: "2026-11-28T12:33:00.000Z",
      },
    ];

    expect((await (await GET(request())).json()).collected).toEqual({ sent: 1, failed: 0, skipped: 0 });
    expect(fake.sendSms).toHaveBeenCalledWith("+60123456777", expect.stringContaining("Floor 3 garbage was collected at 8:33 pm."));
    expect((await (await GET(request())).json()).collected).toEqual({ sent: 0, failed: 0, skipped: 1 });
  });

  it("sends nothing when automatic SMS are switched off", async () => {
    fake.setting = { reminder_lead_minutes: 60, reminders_enabled: false, collected_sms_enabled: false };
    fake.due = [{ log_id: 5, schedule_id: 7, user_id: 46, phone_number: "+60123456777", floor_number: 3, checkin_time: "2026-11-28T12:33:00.000Z" }];

    expect(await (await GET(request())).json()).toEqual({ reminders: { disabled: true }, collected: { disabled: true } });
    expect(fake.sendSms).not.toHaveBeenCalled();
  });
});
