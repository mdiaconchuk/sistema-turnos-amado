const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
const ARGENTINA_DATE_TIME_FORMATTER = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/Argentina/Buenos_Aires",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23",
});

export const APPOINTMENT_GRACE_MINUTES = 15;
export const APPOINTMENT_SLOT_MINUTES = 20;
export const MIN_SCHEDULE_MINUTES = 8 * 60;
export const MAX_SCHEDULE_MINUTES = 20 * 60;
export const PATIENT_NAME_MAX_LENGTH = 30;
export const HEALTH_INSURANCE_MAX_LENGTH = 40;
export const PHONE_MAX_LENGTH = 20;

export function isValidDate(value: unknown): value is string {
  if (typeof value !== "string" || !DATE_RE.test(value)) return false;
  const [y, m, d] = value.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d
  );
}

export function isValidTime(value: unknown): value is string {
  return typeof value === "string" && TIME_RE.test(value);
}

export function isValidPatientName(value: string): boolean {
  return value.length > 0 && /^[\p{L}\p{M} ]+$/u.test(value);
}

export function timeToMinutes(time: string): number {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
}

function argentinaWallClockTimestamp(date: string, time: string): number {
  const [year, month, day] = date.split("-").map(Number);
  const [hour, minute] = time.split(":").map(Number);
  return Date.UTC(year, month - 1, day, hour, minute);
}

function currentArgentinaWallClockTimestamp(now: Date): number {
  const parts = Object.fromEntries(
    ARGENTINA_DATE_TIME_FORMATTER.formatToParts(now).map(({ type, value }) => [type, Number(value)])
  );
  return Date.UTC(
    parts.year,
    parts.month - 1,
    parts.day,
    parts.hour,
    parts.minute,
    parts.second,
    now.getMilliseconds()
  );
}

export function isAppointmentStartInFuture(date: string, time: string, now = new Date()): boolean {
  return argentinaWallClockTimestamp(date, time) > currentArgentinaWallClockTimestamp(now);
}

export function isWithinAppointmentGracePeriod(date: string, time: string, now = new Date()): boolean {
  return (
    currentArgentinaWallClockTimestamp(now) <=
    argentinaWallClockTimestamp(date, time) + APPOINTMENT_GRACE_MINUTES * 60_000
  );
}

// 0 = domingo ... 6 = sábado (calculado en UTC para evitar corrimientos de día)
export function weekdayOf(date: string): number {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}