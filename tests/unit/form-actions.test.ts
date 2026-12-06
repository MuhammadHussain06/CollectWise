import { beforeEach, describe, expect, it, vi } from "vitest";

const actions = vi.hoisted(() => ({
  checkIn: vi.fn(),
  undoCheckIn: vi.fn(),
  saveCollectionSchedule: vi.fn(),
  cancelCollectionSchedule: vi.fn(),
  updateSmsSettings: vi.fn(),
  submitDemoReply: vi.fn(),
  clearDemoReports: vi.fn(),
  savePerson: vi.fn(),
  removePerson: vi.fn(),
  reopenCollection: vi.fn(),
  sendManualAlert: vi.fn(),
  resolveReport: vi.fn(),
}));

vi.mock("@/app/actions", () => actions);

const { checkInAction, saveScheduleAction } = await import("@/app/form-actions");

describe("form actions", () => {
  beforeEach(() => {
    Object.values(actions).forEach((fn) => fn.mockReset());
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  it("returns the result on success", async () => {
    actions.checkIn.mockResolvedValue(91);
    expect(await checkInAction(7, 43)).toEqual({ ok: true, data: 91 });
  });

  it("returns known messages so the UI can translate them", async () => {
    actions.checkIn.mockRejectedValue(new Error("This schedule is not open for check-in."));
    expect(await checkInAction(7, 43)).toEqual({ ok: false, error: "This schedule is not open for check-in." });
  });

  it("hides unexpected errors behind a generic message and logs them", async () => {
    actions.saveCollectionSchedule.mockRejectedValue(new Error("connection refused at 10.0.0.5:5432"));
    expect(await saveScheduleAction(new FormData())).toEqual({ ok: false, error: "GENERIC" });
    expect(console.error).toHaveBeenCalled();
  });

  it("lets redirects through so expired sessions still go to sign-in", async () => {
    const redirect = Object.assign(new Error("NEXT_REDIRECT"), { digest: "NEXT_REDIRECT;replace;/dashboard;307;" });
    actions.saveCollectionSchedule.mockRejectedValue(redirect);
    await expect(saveScheduleAction(new FormData())).rejects.toBe(redirect);
  });
});
