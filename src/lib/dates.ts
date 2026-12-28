/**
 * Dates are stored as local wall-clock text: "YYYY-MM-DD" and "YYYY-MM-DDTHH:MM".
 * A 08:00 appointment stays at 08:00 whatever the server's time zone, and text sorts by date.
 */

export const TIME_ZONE = "Europe/Paris";

const DATE = /^(\d{4})-(\d{2})-(\d{2})$/;
const DATE_TIME = /^(\d{4}-\d{2}-\d{2})T([01]\d|2[0-3]):[0-5]\d$/;

export function isIsoDate(value: string): boolean {
  const m = DATE.exec(value);
  if (!m) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function isIsoDateTime(value: string): boolean {
  const m = DATE_TIME.exec(value);
  return m !== null && isIsoDate(m[1]!);
}

/** Current local date and time in France, "YYYY-MM-DDTHH:MM". */
export function nowLocal(now = new Date()): string {
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone: TIME_ZONE,
    dateStyle: "short",
    timeStyle: "short",
  })
    .format(now)
    .replace(" ", "T");
}

export const todayLocal = (now = new Date()) => nowLocal(now).slice(0, 10);

/** Wall-clock arithmetic, done in UTC so daylight saving never shifts it. */
export function addMinutes(dateTime: string, minutes: number): string {
  const time = new Date(`${dateTime}:00Z`).getTime() + minutes * 60_000;
  return new Date(time).toISOString().slice(0, 16);
}

export function minutesBetween(start: string, end: string): number {
  return (Date.parse(`${end}:00Z`) - Date.parse(`${start}:00Z`)) / 60_000;
}

export const addDays = (date: string, days: number) =>
  addMinutes(`${date}T00:00`, days * 1440).slice(0, 10);

/** "2026-03-09" → "09/03/2026" */
export function formatDate(iso: string): string {
  const [y, m, d] = iso.slice(0, 10).split("-");
  return `${d}/${m}/${y}`;
}

/** "09/03/2026" → "2026-03-09", or null when it is not a real date. */
export function parseFrenchDate(text: string): string | null {
  const m = /^(\d{1,2})[/.\- ](\d{1,2})[/.\- ](\d{4})$/.exec(text.trim());
  if (!m) return null;
  const iso = `${m[3]}-${m[2]!.padStart(2, "0")}-${m[1]!.padStart(2, "0")}`;
  return isIsoDate(iso) ? iso : null;
}

const weekday = new Intl.DateTimeFormat("fr-FR", { weekday: "short", timeZone: "UTC" });
const month = new Intl.DateTimeFormat("fr-FR", { month: "short", timeZone: "UTC" });
const monthYear = new Intl.DateTimeFormat("fr-FR", {
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});
const utc = (iso: string) => new Date(`${iso.slice(0, 10)}T00:00:00Z`);

export const formatWeekday = (iso: string) => weekday.format(utc(iso));
export const formatMonthShort = (iso: string) => month.format(utc(iso));
export const formatMonthYear = (iso: string) => monthYear.format(utc(iso));

/** "lun. 09/03/2026, 08:00 – 17:00", or both dates when it lasts several days. */
export function formatRange(start: string, end: string): string {
  const from = `${formatWeekday(start)} ${formatDate(start)}, ${start.slice(11)}`;
  return start.slice(0, 10) === end.slice(0, 10)
    ? `${from} – ${end.slice(11)}`
    : `${from} au ${formatWeekday(end)} ${formatDate(end)}, ${end.slice(11)}`;
}
