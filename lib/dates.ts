// All timezone-aware date formatting lives here.
// Timestamps from the API are UTC (end with "Z"). The browser's Intl engine
// auto-converts them to the user's local timezone — no hardcoding needed.

/** Returns today's date as "YYYY-MM-DD" in the browser's local timezone. */
export function localTodayString(): string {
  const d = new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/** Formats a "YYYY-MM-DD" reflection date for display (no timezone shift). */
export function formatDate(dateStr: string): string {
  // Append T00:00:00 without Z so it is parsed as local midnight, not UTC.
  return new Date(`${dateStr}T00:00:00`).toLocaleDateString(undefined, {
    weekday: "short",
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

/** Formats a UTC ISO timestamp into the browser's local timezone. */
export function formatDateTime(isoStr: string | null | undefined): string {
  if (!isoStr) return "—";
  // Ensure the string is parsed as UTC (add Z if missing).
  const utc = isoStr.endsWith("Z") ? isoStr : isoStr + "Z";
  return new Date(utc).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZoneName: "short",
  });
}

/** The IANA timezone name detected from the browser (e.g. "Asia/Kolkata"). */
export const browserTimezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
