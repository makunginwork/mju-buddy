import type { BuildingStatusInfo } from "@/types";

interface TimeWindow {
  days: Set<number>; // 0 = Sun, 1 = Mon, ..., 6 = Sat
  openMinutes: number;
  closeMinutes: number;
}

function toMinutes(hh: string, mm: string): number {
  return Number(hh) * 60 + Number(mm);
}

function getBangkokClock(now: Date): { dayOfWeek: number; minutesOfDay: number } {
  const bkkMs = now.getTime() + 7 * 60 * 60 * 1000;
  const bkk = new Date(bkkMs);
  return {
    dayOfWeek: bkk.getUTCDay(),
    minutesOfDay: bkk.getUTCHours() * 60 + bkk.getUTCMinutes(),
  };
}

function parseDaysMask(segment: string): Set<number> {
  if (/ทุกวัน/.test(segment)) {
    return new Set([0, 1, 2, 3, 4, 5, 6]);
  }
  if (/ส\.?\s*[-–]\s*อา\.?|เสาร์\s*[-–]\s*อาทิตย์/.test(segment)) {
    return new Set([0, 6]);
  }
  if (/จ\.?\s*[-–]\s*ศ\.?|จันทร์\s*[-–]\s*ศุกร์/.test(segment)) {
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

/**
 * Evaluates a building's live open/closing-soon/closed status in Asia/Bangkok (UTC+7).
 */
export function getBuildingOpenStatus(
  openHours: string,
  now: Date = new Date()
): BuildingStatusInfo {
  if (/^ปิด/.test(openHours.trim()) && parseTimeWindows(openHours).length === 0) {
    return {
      status: "closed",
      minutesUntilClose: null,
      statusLabel: "ปิดทำการชั่วคราว",
    };
  }

  const windows = parseTimeWindows(openHours);
  if (windows.length === 0) {
    return {
      status: "unknown",
      minutesUntilClose: null,
      statusLabel: "ตรวจสอบเวลาทำการ",
    };
  }

  const { dayOfWeek, minutesOfDay } = getBangkokClock(now);
  const matchingWindows = windows.filter((w) => w.days.has(dayOfWeek));

  if (matchingWindows.length === 0) {
    return {
      status: "closed",
      minutesUntilClose: null,
      statusLabel: "ปิดทำการวันนี้",
    };
  }

  for (const win of matchingWindows) {
    if (minutesOfDay >= win.openMinutes && minutesOfDay < win.closeMinutes) {
      const remaining = win.closeMinutes - minutesOfDay;
      if (remaining <= 30) {
        return {
          status: "closing_soon",
          minutesUntilClose: remaining,
          statusLabel: `ใกล้ปิดในอีก ${remaining} นาที`,
        };
      }
      return {
        status: "open",
        minutesUntilClose: remaining,
        statusLabel: "เปิดให้บริการอยู่",
      };
    }
  }

  return {
    status: "closed",
    minutesUntilClose: null,
    statusLabel: "ปิดทำการในขณะนี้",
  };
}
