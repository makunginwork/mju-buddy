import thaiHolidaysJson from "@/data/thai_holidays.json";
import type {
  BuildingLocation,
  BuildingStatusInfo,
  Language,
  TramStop,
} from "@/types";

export interface ThaiHoliday {
  date: string; // YYYY-MM-DD in Asia/Bangkok
  nameTh: string;
  nameEn: string;
  nameZh: string;
}

const THAI_HOLIDAYS: ThaiHoliday[] = thaiHolidaysJson as ThaiHoliday[];
const THAI_HOLIDAY_MAP = new Map<string, ThaiHoliday>(
  THAI_HOLIDAYS.map((h) => [h.date, h])
);

interface TimeWindow {
  days: Set<number>; // 0 = Sun, 1 = Mon, ..., 6 = Sat
  openMinutes: number;
  closeMinutes: number;
}

function toMinutes(hh: string, mm: string): number {
  return Number(hh) * 60 + Number(mm);
}

function getBangkokClock(now: Date): {
  dayOfWeek: number;
  minutesOfDay: number;
  isoDate: string;
} {
  const bkkMs = now.getTime() + 7 * 60 * 60 * 1000;
  const bkk = new Date(bkkMs);
  const year = bkk.getUTCFullYear();
  const month = String(bkk.getUTCMonth() + 1).padStart(2, "0");
  const day = String(bkk.getUTCDate()).padStart(2, "0");
  return {
    dayOfWeek: bkk.getUTCDay(),
    minutesOfDay: bkk.getUTCHours() * 60 + bkk.getUTCMinutes(),
    isoDate: `${year}-${month}-${day}`,
  };
}

export function getThaiHolidayOnDate(now: Date = new Date()): ThaiHoliday | null {
  const { isoDate } = getBangkokClock(now);
  return THAI_HOLIDAY_MAP.get(isoDate) ?? null;
}

export function getUpcomingThaiHolidays(
  now: Date = new Date(),
  limit = 3
): ThaiHoliday[] {
  const { isoDate } = getBangkokClock(now);
  return THAI_HOLIDAYS.filter((h) => h.date >= isoDate).slice(0, Math.max(1, limit));
}

export function getLocalizedHolidayName(
  holiday: ThaiHoliday,
  lang: Language = "th"
): string {
  if (lang === "en") return holiday.nameEn;
  if (lang === "zh") return holiday.nameZh;
  return holiday.nameTh;
}

function parseDaysMask(segment: string): Set<number> {
  if (/ทุกวัน|daily/i.test(segment)) {
    return new Set([0, 1, 2, 3, 4, 5, 6]);
  }
  if (/ส\.?\s*[-–]\s*อา\.?|เสาร์\s*[-–]\s*อาทิตย์|sat\s*[-–]\s*sun/i.test(segment)) {
    return new Set([0, 6]);
  }
  if (/จ\.?\s*[-–]\s*ศ\.?|จันทร์\s*[-–]\s*ศุกร์|mon\s*[-–]\s*fri/i.test(segment)) {
    return new Set([1, 2, 3, 4, 5]);
  }
  // Default when no day range is specified on a campus office: every day
  return new Set([0, 1, 2, 3, 4, 5, 6]);
}

function parseTimeWindows(openHours: string): TimeWindow[] {
  const segments = openHours.split("|").map((s) => s.trim()).filter(Boolean);
  const windows: TimeWindow[] = [];

  for (const segment of segments) {
    const match = /(\d{1,2})[:.](\d{2})\s*[-–]\s*(\d{1,2})[:.](\d{2})/.exec(
      segment
    );
    if (!match) continue;

    windows.push({
      days: parseDaysMask(segment),
      openMinutes: toMinutes(match[1], match[2]),
      closeMinutes: toMinutes(match[3], match[4]),
    });
  }

  return windows;
}

function isTemporaryClosedText(openHours: string): boolean {
  return (
    /^(?:ปิด|closed|暂停)/i.test(openHours.trim()) &&
    parseTimeWindows(openHours).length === 0
  );
}

function formatStatusLabel(
  kind: "temp_closed" | "unknown" | "closed_today" | "closing_soon" | "open" | "closed",
  lang: Language,
  remainingMinutes?: number
): string {
  if (lang === "en") {
    switch (kind) {
      case "temp_closed":
        return "Temporarily Closed";
      case "unknown":
        return "Check Opening Hours";
      case "closed_today":
      case "closed":
        return "Closed Now";
      case "closing_soon":
        return `Closing in ${remainingMinutes ?? 0} min`;
      case "open":
        return "Open Now";
    }
  }
  if (lang === "zh") {
    switch (kind) {
      case "temp_closed":
        return "已打烊（暂停开放）";
      case "unknown":
        return "请确认开放时间";
      case "closed_today":
      case "closed":
        return "已打烊";
      case "closing_soon":
        return `即将打烊 (${remainingMinutes ?? 0} 分钟)`;
      case "open":
        return "营业中";
    }
  }
  switch (kind) {
    case "temp_closed":
      return "ปิดทำการชั่วคราว";
    case "unknown":
      return "ตรวจสอบเวลาทำการ";
    case "closed_today":
      return "ปิดทำการวันนี้";
    case "closing_soon":
      return `ใกล้ปิดในอีก ${remainingMinutes ?? 0} นาที`;
    case "open":
      return "เปิดให้บริการอยู่";
    case "closed":
      return "ปิดทำการในขณะนี้";
  }
}

/**
 * Evaluates a building's live open/closing-soon/closed status in Asia/Bangkok (UTC+7).
 */
export function getBuildingOpenStatus(
  openHours: string,
  now: Date = new Date(),
  lang: Language = "th"
): BuildingStatusInfo {
  if (isTemporaryClosedText(openHours)) {
    return {
      status: "closed",
      minutesUntilClose: null,
      statusLabel: formatStatusLabel("temp_closed", lang),
    };
  }

  const windows = parseTimeWindows(openHours);
  if (windows.length === 0) {
    return {
      status: "unknown",
      minutesUntilClose: null,
      statusLabel: formatStatusLabel("unknown", lang),
    };
  }

  const { dayOfWeek, minutesOfDay, isoDate } = getBangkokClock(now);
  const matchingWindows = windows.filter((w) => w.days.has(dayOfWeek));

  if (matchingWindows.length === 0) {
    return {
      status: "closed",
      minutesUntilClose: null,
      statusLabel: formatStatusLabel("closed_today", lang),
    };
  }

  // Official Mon-Fri government/university offices close on Thai public holidays
  const isWeekdayOnlyOffice = !windows.some(
    (w) => w.days.has(0) || w.days.has(6)
  );
  const holiday = isWeekdayOnlyOffice
    ? (THAI_HOLIDAY_MAP.get(isoDate) ?? null)
    : null;
  if (holiday) {
    const holidayLabel =
      lang === "en"
        ? `Closed · Public Holiday (${holiday.nameEn})`
        : lang === "zh"
          ? `法定节假日休馆（${holiday.nameZh}）`
          : `ปิดวันหยุดราชการ (${holiday.nameTh})`;
    return {
      status: "closed",
      minutesUntilClose: null,
      statusLabel: holidayLabel,
    };
  }

  for (const win of matchingWindows) {
    if (minutesOfDay >= win.openMinutes && minutesOfDay < win.closeMinutes) {
      const remaining = win.closeMinutes - minutesOfDay;
      if (remaining <= 30) {
        return {
          status: "closing_soon",
          minutesUntilClose: remaining,
          statusLabel: formatStatusLabel("closing_soon", lang, remaining),
        };
      }
      return {
        status: "open",
        minutesUntilClose: remaining,
        statusLabel: formatStatusLabel("open", lang),
      };
    }
  }

  return {
    status: "closed",
    minutesUntilClose: null,
    statusLabel: formatStatusLabel("closed", lang),
  };
}

/**
 * Evaluates a BuildingLocation (or hours string) status in Asia/Bangkok (UTC+7) with localized label.
 */
export function getLocationStatus(
  location: Pick<BuildingLocation, "openHours"> | string,
  now: Date = new Date(),
  lang: Language = "th"
): BuildingStatusInfo {
  const openHours = typeof location === "string" ? location : location.openHours;
  return getBuildingOpenStatus(openHours, now, lang);
}

/**
 * Returns the localized location display name for the active language, falling back cleanly.
 */
export function getLocalizedLocationName(
  location: Pick<BuildingLocation, "name" | "nameEn" | "nameZh">,
  lang: Language = "th"
): string {
  if (lang === "en") return location.nameEn?.trim() || location.name;
  if (lang === "zh") return location.nameZh?.trim() || location.name;
  return location.name;
}

/**
 * Returns the localized opening hours string for the active language, preserving temporary-closed overrides.
 */
export function getLocalizedOpenHours(
  location: Pick<BuildingLocation, "openHours" | "openHoursEn" | "openHoursZh">,
  lang: Language = "th"
): string {
  if (isTemporaryClosedText(location.openHours)) {
    if (lang === "en") return "Temporarily Closed";
    if (lang === "zh") return "暂停开放";
    return location.openHours;
  }
  if (lang === "en") return location.openHoursEn?.trim() || location.openHours;
  if (lang === "zh") return location.openHoursZh?.trim() || location.openHours;
  return location.openHours;
}

/**
 * Returns the localized location description for the active language when available.
 */
export function getLocalizedLocationDescription(
  location: Pick<BuildingLocation, "description" | "descriptionEn" | "descriptionZh">,
  lang: Language = "th"
): string | undefined {
  if (lang === "en") return location.descriptionEn?.trim() || location.description;
  if (lang === "zh") return location.descriptionZh?.trim() || location.description;
  return location.description;
}

/**
 * Returns the localized tram stop name for the active language when available.
 */
export function getLocalizedTramStopName(
  stop: Pick<TramStop, "stopName" | "stopNameEn" | "stopNameZh">,
  lang: Language = "th"
): string {
  if (lang === "en") return stop.stopNameEn?.trim() || stop.stopName;
  if (lang === "zh") return stop.stopNameZh?.trim() || stop.stopName;
  return stop.stopName;
}
