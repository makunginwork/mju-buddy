import { describe, expect, it } from "vitest";
import { getBuildingOpenStatus } from "./time-aware";

function bkkDate(isoWithoutOffset: string): Date {
  return new Date(`${isoWithoutOffset}+07:00`);
}

describe("getBuildingOpenStatus (Asia/Bangkok UTC+7)", () => {
  it("reports open during weekday working hours", () => {
    const res = getBuildingOpenStatus(
      "08:30 - 16:30 น. (จันทร์-ศุกร์)",
      bkkDate("2026-12-07T10:15:00") // Monday
    );
    expect(res.status).toBe("open");
    expect(res.minutesUntilClose).toBeGreaterThan(30);
  });

  it("warns closing_soon within 30 minutes of closing", () => {
    const res = getBuildingOpenStatus(
      "08:30 - 16:30 น. (จันทร์-ศุกร์)",
      bkkDate("2026-12-07T16:15:00") // Monday 16:15
    );
    expect(res.status).toBe("closing_soon");
    expect(res.minutesUntilClose).toBe(15);
    expect(res.statusLabel).toContain("15");
  });

  it("reports closed on weekends for weekday-only offices", () => {
    const res = getBuildingOpenStatus(
      "08:30 - 16:30 น. (จันทร์-ศุกร์)",
      bkkDate("2026-12-06T11:00:00") // Sunday
    );
    expect(res.status).toBe("closed");
  });

  it("parses split weekday and weekend library schedules", () => {
    const sat = getBuildingOpenStatus(
      "จ-ศ 08:30 - 19:00 น. | ส-อา 10:00 - 18:00 น.",
      bkkDate("2026-12-05T17:45:00") // Saturday 17:45
    );
    expect(sat.status).toBe("closing_soon");
    expect(sat.minutesUntilClose).toBe(15);

    const mon = getBuildingOpenStatus(
      "จ-ศ 08:30 - 19:00 น. | ส-อา 10:00 - 18:00 น.",
      bkkDate("2026-12-07T18:00:00") // Monday 18:00
    );
    expect(mon.status).toBe("open");
    expect(mon.minutesUntilClose).toBe(60);
  });

  it("supports daily schedules (ทุกวัน)", () => {
    const sun = getBuildingOpenStatus(
      "06:30 - 20:00 น. (ทุกวัน)",
      bkkDate("2026-12-06T09:00:00") // Sunday
    );
    expect(sun.status).toBe("open");
  });

  it("handles dotted Thai weekday abbreviations (จ.-ศ.) and temporary closed overrides", () => {
    const sat = getBuildingOpenStatus(
      "จ.-ศ. 08:30-16:30",
      bkkDate("2026-12-05T10:00:00")
    );
    expect(sat.status).toBe("closed");

    const overrideClosed = getBuildingOpenStatus(
      "ปิดชั่วคราว (ซ้อมรับปริญญา)",
      bkkDate("2026-12-07T10:00:00")
    );
    expect(overrideClosed.status).toBe("closed");
  });
});
