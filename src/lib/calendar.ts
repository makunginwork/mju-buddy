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

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/\r\n|\r|\n/g, "\\n")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,");
}

/**
 * Generates RFC 5545 .ics calendar file content for Apple Calendar, Outlook, and mobile devices.
 * Returns null if dateIso is missing or invalid.
 */
export function buildIcsContent(input: CalendarEventInput): string | null {
  const rawDate = input.dateIso?.trim();
  if (!rawDate || !/^\d{4}-\d{2}-\d{2}$/.test(rawDate)) {
    return null;
  }

  const startStr = rawDate.replace(/-/g, "");
  const endStr = addDaysIso(rawDate, 1);
  const summary = escapeIcsText(input.title.trim() || "LocalOps AI Action");
  const uid = `localops-${startStr}-${Math.abs(
    Array.from(summary).reduce((acc, ch) => (acc * 31 + ch.charCodeAt(0)) | 0, 7)
  )}@localops.ai`;
  const stamp = `${startStr}T000000Z`;

  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//LocalOps AI//Smart Area Assistant//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${uid}`,
    `DTSTAMP:${stamp}`,
    `DTSTART;VALUE=DATE:${startStr}`,
    `DTEND;VALUE=DATE:${endStr}`,
    `SUMMARY:${summary}`,
  ];

  if (input.location?.trim()) {
    lines.push(`LOCATION:${escapeIcsText(input.location.trim())}`);
  }
  if (input.details?.trim()) {
    lines.push(`DESCRIPTION:${escapeIcsText(input.details.trim())}`);
  }

  lines.push("END:VEVENT", "END:VCALENDAR");
  return `${lines.join("\r\n")}\r\n`;
}

export function buildIcsDataUri(input: CalendarEventInput): string | null {
  const content = buildIcsContent(input);
  if (!content) return null;
  return `data:text/calendar;charset=utf-8,${encodeURIComponent(content)}`;
}
