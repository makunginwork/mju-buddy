import { describe, expect, it } from "vitest";
import { buildGoogleCalendarUrl } from "./calendar";

describe("buildGoogleCalendarUrl", () => {
  it("builds a valid Google Calendar template link for a YYYY-MM-DD deadline", () => {
    const url = buildGoogleCalendarUrl({
      title: "ยื่นคำร้อง มจ.16",
      dateIso: "2026-12-20",
      location: "อาคารอำนวย ยศสุข มหาวิทยาลัยแม่โจ้",
      details: "กรอกคำร้องและให้อาจารย์ที่ปรึกษาลงนาม",
    });

    expect(url).not.toBeNull();
    const parsed = new URL(url!);
    expect(parsed.origin + parsed.pathname).toBe(
      "https://calendar.google.com/calendar/render"
    );
    expect(parsed.searchParams.get("action")).toBe("TEMPLATE");
    expect(parsed.searchParams.get("dates")).toBe("20261220/20261221");
    expect(parsed.searchParams.get("text")).toBe("ยื่นคำร้อง มจ.16");
    expect(parsed.searchParams.get("location")).toBe(
      "อาคารอำนวย ยศสุข มหาวิทยาลัยแม่โจ้"
    );
  });

  it("returns null when dateIso is missing or invalid", () => {
    expect(
      buildGoogleCalendarUrl({ title: "ทดสอบ", dateIso: null })
    ).toBeNull();
    expect(
      buildGoogleCalendarUrl({ title: "ทดสอบ", dateIso: "ไม่ระบุ" })
    ).toBeNull();
  });
});
