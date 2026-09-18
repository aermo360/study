/** Backend trzyma UTC; UI pokazuje i przyjmuje czas w Europe/Warsaw. */
export const APP_TZ = "Europe/Warsaw";

const partsFmt = new Intl.DateTimeFormat("en-GB", {
  timeZone: APP_TZ,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23",
});

function warsawParts(date: Date) {
  const p = Object.fromEntries(partsFmt.formatToParts(date).map((x) => [x.type, x.value]));
  return { y: +p.year, m: +p.month, d: +p.day, h: +p.hour, min: +p.minute, s: +p.second };
}

/** Offset Warsaw względem UTC (ms) w danej chwili. */
function offsetAt(date: Date): number {
  const p = warsawParts(date);
  return Date.UTC(p.y, p.m - 1, p.d, p.h, p.min, p.s) - Math.floor(date.getTime() / 1000) * 1000;
}

/** "2026-10-04T08:00" (czas lokalny Warszawy, np. z <input type="datetime-local">) → Date (UTC). */
export function warsawLocalToUtc(local: string): Date {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(local);
  if (!m) throw new Error(`Invalid local datetime: ${local}`);
  const naive = Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]);
  let result = naive - offsetAt(new Date(naive));
  result = naive - offsetAt(new Date(result)); // korekta przy zmianie czasu
  return new Date(result);
}

/** Date → "2026-10-04T08:00" w czasie Warszawy (wartość dla datetime-local). */
export function utcToWarsawLocal(date: Date): string {
  const p = warsawParts(date);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${p.y}-${pad(p.m)}-${pad(p.d)}T${pad(p.h)}:${pad(p.min)}`;
}

/** Miesiąc rozliczeniowy "YYYY-MM" liczony w czasie Warszawy. */
export function warsawMonth(date: Date): string {
  return utcToWarsawLocal(date).slice(0, 7);
}

/** Dodaje dni kalendarzowe w czasie Warszawy (godzina zegarowa zostaje ta sama mimo DST). */
export function addWarsawDays(date: Date, days: number): Date {
  const [d, t] = utcToWarsawLocal(date).split("T");
  const [y, mo, da] = d.split("-").map(Number);
  const shifted = new Date(Date.UTC(y, mo - 1, da + days)).toISOString().slice(0, 10);
  return warsawLocalToUtc(`${shifted}T${t}`);
}

const displayFmt = new Intl.DateTimeFormat("pl-PL", {
  timeZone: APP_TZ,
  weekday: "short",
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

export function formatWarsaw(date: Date): string {
  return displayFmt.format(date);
}

const timeFmt = new Intl.DateTimeFormat("pl-PL", { timeZone: APP_TZ, hour: "2-digit", minute: "2-digit" });
const dayFmt = new Intl.DateTimeFormat("pl-PL", { timeZone: APP_TZ, weekday: "long", day: "numeric", month: "long" });
const weekdayFmt = new Intl.DateTimeFormat("pl-PL", { timeZone: APP_TZ, weekday: "long" });
const shortDayFmt = new Intl.DateTimeFormat("pl-PL", { timeZone: APP_TZ, day: "numeric", month: "short" });

/** "08:00" w czasie Warszawy. */
export const formatWarsawTime = (date: Date) => timeFmt.format(date);
/** "sobota, 19 września". */
export const formatWarsawDay = (date: Date) => dayFmt.format(date);
/** "19 wrz". */
export const formatWarsawShortDay = (date: Date) => shortDayFmt.format(date);
/** Klucz dnia "YYYY-MM-DD" w czasie Warszawy (do grupowania). */
export const warsawDayKey = (date: Date) => utcToWarsawLocal(date).slice(0, 10);

/** "dziś" / "jutro" / "wczoraj" / nazwa dnia tygodnia (do 6 dni) / data. */
export function relativeDayLabel(date: Date, now: Date): string {
  const diff = Math.round(
    (Date.parse(`${warsawDayKey(date)}T00:00:00Z`) - Date.parse(`${warsawDayKey(now)}T00:00:00Z`)) / 86_400_000,
  );
  if (diff === 0) return "dziś";
  if (diff === 1) return "jutro";
  if (diff === -1) return "wczoraj";
  if (diff > 1 && diff < 7) return weekdayFmt.format(date);
  return formatWarsawShortDay(date);
}

/** Pora dnia w Warszawie do powitania. */
export function greeting(now: Date): string {
  const hour = Number(utcToWarsawLocal(now).slice(11, 13));
  if (hour < 5 || hour >= 19) return "Dobry wieczór";
  return "Dzień dobry";
}

const dayMonthFmt = new Intl.DateTimeFormat("pl-PL", { timeZone: APP_TZ, day: "numeric", month: "long" });
/** "22 września". */
export const formatWarsawDayMonth = (date: Date) => dayMonthFmt.format(date);
/** "wtorek". */
export const formatWarsawWeekday = (date: Date) => weekdayFmt.format(date);
