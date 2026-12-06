export interface CalendarEventInput {
  title: string;
  dateIso?: string | null;
  location?: string | null;
  details?: string | null;
}

function addDaysIso(isoDate: string, days: number): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  const utc = new Date(Date.UTC(y, m - 1, d + days));
  const yy = String(utc.getUTCFullYear()).padStart(4, "0");
  const mm = String(utc.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(utc.getUTCDate()).padStart(2, "0");
  return `${yy}${mm}${dd}`;
}

/**
 * Builds a Google Calendar event creation URL for a YYYY-MM-DD deadline.
 * Returns null if no valid ISO date is provided.
 */
export function buildGoogleCalendarUrl(
  input: CalendarEventInput
): string | null {
  const rawDate = input.dateIso?.trim();
  if (!rawDate || !/^\d{4}-\d{2}-\d{2}$/.test(rawDate)) {
    return null;
  }

  const startStr = rawDate.replace(/-/g, "");
  const endStr = addDaysIso(rawDate, 1);
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: input.title.trim() || "กำหนดการจาก LocalOps AI",
    dates: `${startStr}/${endStr}`,
  });

  if (input.location?.trim()) {
    params.set("location", input.location.trim());
  }
  if (input.details?.trim()) {
    params.set("details", input.details.trim());
  }

  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}
