import { describe, expect, it } from "vitest";
import {
  getBuildingOpenStatus,
  getLocalizedLocationName,
  getLocalizedOpenHours,
  getLocationStatus,
} from "./time-aware";
import type { BuildingLocation } from "@/types";

function bkkDate(isoWithoutOffset: string): Date {
  return new Date(`${isoWithoutOffset}+07:00`);
}

describe("getBuildingOpenStatus (Asia/Bangkok UTC+7)", () => {
  it("reports open during weekday working hours", () => {
    const res = getBuildingOpenStatus(
      "08:30 - 16:30 น. (จันทร์-ศุกร์)",
      bkkDate("2026-12-14T10:15:00") // Regular working Monday
    );
    expect(res.status).toBe("open");
    expect(res.minutesUntilClose).toBeGreaterThan(30);
  });

  it("warns closing_soon within 30 minutes of closing", () => {
    const res = getBuildingOpenStatus(
      "08:30 - 16:30 น. (จันทร์-ศุกร์)",
      bkkDate("2026-12-14T16:15:00") // Regular working Monday 16:15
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
      bkkDate("2026-12-14T18:00:00") // Regular working Monday 18:00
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
      bkkDate("2026-12-14T10:00:00")
    );
    expect(overrideClosed.status).toBe("closed");
  });

  it("localizes status labels across TH/EN/ZH and preserves TH default when lang is omitted", () => {
    const loc: BuildingLocation = {
      id: "loc-001",
      name: "อาคารอำนวย ยศสุข",
      nameEn: "Amnuay Yotsuk Building",
      nameZh: "阿努威·约素大楼",
      aliases: [],
      category: "office",
      lat: 18.899,
      lng: 99.012,
      openHours: "08:30 - 16:30 น. (จันทร์-ศุกร์)",
      openHoursEn: "08:30 - 16:30 (Mon-Fri)",
      openHoursZh: "08:30 - 16:30（周一至周五）",
      phone: "053-873458",
    };

    // Omitted lang -> backwards-compatible Thai (regular working Monday)
    const defaultOpen = getLocationStatus(loc, bkkDate("2026-12-14T10:15:00"));
    expect(defaultOpen.statusLabel).toBe("เปิดให้บริการอยู่");

    // EN labels
    expect(getLocationStatus(loc, bkkDate("2026-12-14T10:15:00"), "en").statusLabel).toBe("Open Now");
    expect(getLocationStatus(loc, bkkDate("2026-12-14T16:15:00"), "en").statusLabel).toBe("Closing in 15 min");
    expect(getLocationStatus(loc, bkkDate("2026-12-14T18:00:00"), "en").statusLabel).toBe("Closed Now");

    // ZH labels
    expect(getLocationStatus(loc, bkkDate("2026-12-14T10:15:00"), "zh").statusLabel).toBe("营业中");
    const zhSoon = getLocationStatus(loc, bkkDate("2026-12-14T16:15:00"), "zh");
    expect(zhSoon.status).toBe("closing_soon");
    expect(zhSoon.statusLabel).toContain("即将打烊");
    expect(zhSoon.statusLabel).toContain("15");
    expect(getLocationStatus(loc, bkkDate("2026-12-14T18:00:00"), "zh").statusLabel).toBe("已打烊");

    // Localized location names & hours
    expect(getLocalizedLocationName(loc, "th")).toBe("อาคารอำนวย ยศสุข");
    expect(getLocalizedLocationName(loc, "en")).toBe("Amnuay Yotsuk Building");
    expect(getLocalizedLocationName(loc, "zh")).toBe("阿努威·约素大楼");
    expect(getLocalizedOpenHours(loc, "en")).toBe("08:30 - 16:30 (Mon-Fri)");
    expect(getLocalizedOpenHours(loc, "zh")).toBe("08:30 - 16:30（周一至周五）");

    // Temporary-closed override should not leak normal EN/ZH schedule
    const overriddenLoc = { ...loc, openHours: "ปิดชั่วคราว" };
    expect(getLocalizedOpenHours(overriddenLoc, "en")).toBe("Temporarily Closed");
    expect(getLocalizedOpenHours(overriddenLoc, "zh")).toBe("暂停开放");
  });
});
