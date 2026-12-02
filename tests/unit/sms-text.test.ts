import { describe, expect, it } from "vitest";
import { collectedMessage, englishTime, malayTime, reminderMessage } from "@/lib/sms-text";

describe("SMS text", () => {
  it("formats Malaysia time in Malay and English", () => {
    expect(malayTime("2026-12-17T01:05:00.000Z")).toBe("9:05 pagi");
    expect(malayTime("2026-12-17T04:30:00.000Z")).toBe("12:30 tengah hari");
    expect(malayTime("2026-12-17T09:00:00.000Z")).toBe("5:00 petang");
    expect(malayTime("2026-12-17T12:33:00.000Z")).toBe("8:33 malam");
    expect(malayTime("2026-12-16T16:10:00.000Z")).toBe("12:10 pagi");
    expect(englishTime("2026-12-17T12:33:00.000Z")).toBe("8:33 pm");
  });

  it("keeps the collected SMS to one part for the longest floor number and time", () => {
    expect(collectedMessage(99, "2026-12-17T04:30:00.000Z").length).toBeLessThanOrEqual(160);
  });

  it("writes the collected and reminder messages in both languages", () => {
    expect(collectedMessage(3, "2026-12-17T12:33:00.000Z")).toBe(
      "CollectWise:\n" +
        "Sampah Tingkat 3 dikutip pada 8:33 malam. Tidak dikutip? Balas SMS ini.\n" +
        "Floor 3 collected at 8:33 pm. Not collected? Reply to this SMS.",
    );
    expect(reminderMessage(3, "2026-12-17T09:00:00.000Z")).toBe(
      "CollectWise:\n" +
        "Sampah Tingkat 3 akan dikutip pada 5:00 petang, 17 Dis. Sila letak sampah di tempat sampah tingkat.\n" +
        "Floor 3 garbage will be collected at 5:00 pm, 17 Dec. Please put it at the floor bin point.",
    );
  });
});
