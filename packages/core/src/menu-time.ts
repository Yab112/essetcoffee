// "Is this served right now?" for the café menu. Every time is café time
// (Africa/Addis_Ababa), whatever the clock of the server or the phone says.
// No database imports: the API, the admin and the guest page all use it.

import type { MenuHours } from "./types/menu";

export const CAFE_TZ = "Africa/Addis_Ababa";

export type CafeNow = {
  /** "YYYY-MM-DD" */
  date: string;
  /** 0 = Sunday … 6 = Saturday */
  day: number;
  /** Minutes since midnight. */
  minutes: number;
};

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
let fmt: Intl.DateTimeFormat | null = null;

/** The café's date, weekday and time of day at `at` (default: now). */
export function cafeNow(at: Date | number = new Date()): CafeNow {
  fmt ??= new Intl.DateTimeFormat("en-US", {
    timeZone: CAFE_TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
  const p: Record<string, string> = {};
  for (const x of fmt.formatToParts(typeof at === "number" ? new Date(at) : at)) p[x.type] = x.value;
  return { date: `${p.year}-${p.month}-${p.day}`, day: WEEKDAYS.indexOf(p.weekday), minutes: (Number(p.hour) % 24) * 60 + Number(p.minute) };
}

export const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;

/** "07:30" → 450. */
export const toMinutes = (hhmm: string) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5));

/** "07:00" → "7:00". */
export const clock = (hhmm: string) => hhmm.replace(/^0(\d)/, "$1");

const allDays = (h: MenuHours) => !h.days.length || h.days.length >= 7;
const onDay = (h: MenuHours, day: number) => allDays(h) || h.days.includes(day);

/** True when `hours` is null (always served) or `now` falls inside it. */
export function isOpen(hours: MenuHours | null | undefined, now: CafeNow): boolean {
  if (!hours) return true;
  const from = toMinutes(hours.from);
  const to = toMinutes(hours.to);
  const m = now.minutes;
  if (from < to) return onDay(hours, now.day) && m >= from && m < to;
  // runs past midnight: the late part belongs to the day before
  return (onDay(hours, now.day) && m >= from) || (onDay(hours, (now.day + 6) % 7) && m < to);
}

export type NextOpen = { from: string; inDays: number; day: number };

/** When it is next served (later today, tomorrow, …), or null if it is open now or never. */
export function nextOpen(hours: MenuHours | null | undefined, now: CafeNow): NextOpen | null {
  if (!hours || isOpen(hours, now)) return null;
  const from = toMinutes(hours.from);
  for (let d = 0; d < 8; d++) {
    const day = (now.day + d) % 7;
    if (!onDay(hours, day)) continue;
    if (d === 0 && now.minutes >= from) continue;
    return { from: hours.from, inDays: d, day };
  }
  return null;
}

/** Seasonal items: between the two dates, inclusive. Dates are "YYYY-MM-DD". */
export const inSeason = (i: { availableFrom?: string | null; availableTo?: string | null }, today: string) =>
  (!i.availableFrom || i.availableFrom <= today) && (!i.availableTo || i.availableTo >= today);

/** The offer price applies today. */
export const promoActive = (i: { promoPrice?: number | null; promoFrom?: string | null; promoTo?: string | null }, today: string) =>
  i.promoPrice != null && (!i.promoFrom || i.promoFrom <= today) && (!i.promoTo || i.promoTo >= today);

/** A section and one of its items: both must be open. Returns what to tell guests when they aren't. */
export function servedNow(section: { hours?: MenuHours | null }, item: { hours?: MenuHours | null } | null, now: CafeNow) {
  const closed = [section.hours, item?.hours].filter((h): h is MenuHours => !!h && !isOpen(h, now));
  if (!closed.length) return { open: true as const, next: null };
  // the one that opens last decides
  const nexts = closed.map((h) => nextOpen(h, now));
  if (nexts.some((n) => !n)) return { open: false as const, next: null };
  const next = (nexts as NextOpen[]).sort((a, b) => a.inDays - b.inDays || toMinutes(b.from) - toMinutes(a.from)).at(-1)!;
  return { open: false as const, next };
}

const DAY_NAMES = {
  en: ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
  short: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
  am: ["እሑድ", "ሰኞ", "ማክሰኞ", "ረቡዕ", "ሐሙስ", "ዓርብ", "ቅዳሜ"],
};

/** "Mon–Fri", "Sat, Sun", or "" for every day. Weeks start on Monday. */
export function daysText(days: number[], lang: "en" | "am" = "en") {
  if (!days.length || days.length >= 7) return "";
  const names = lang === "am" ? DAY_NAMES.am : DAY_NAMES.short;
  const week = [1, 2, 3, 4, 5, 6, 0];
  // runs of neighbouring days, by their place in a Monday-first week
  const runs: number[][] = [];
  week.forEach((d, k) => {
    if (!days.includes(d)) return;
    const last = runs.at(-1);
    if (last && week.indexOf(last.at(-1)!) === k - 1) last.push(d);
    else runs.push([d]);
  });
  return runs.map((r) => (r.length > 2 ? `${names[r[0]]}–${names[r.at(-1)!]}` : r.map((d) => names[d]).join(", "))).join(", ");
}

/** "7:00–11:00", with the days when not every day: "Mon–Fri 7:00–11:00". */
export function hoursText(h: MenuHours, lang: "en" | "am" = "en") {
  const days = daysText(h.days, lang);
  return `${days ? `${days} ` : ""}${clock(h.from)}–${clock(h.to)}`;
}

/** "from 7:00", "tomorrow from 7:00", "Monday from 7:00" (and Amharic). */
export function nextOpenText(n: NextOpen, lang: "en" | "am" = "en") {
  const t = clock(n.from);
  if (lang === "am") {
    const when = n.inDays === 0 ? "" : n.inDays === 1 ? "ነገ " : `${DAY_NAMES.am[n.day]} `;
    return `${when}ከ${t} ጀምሮ`;
  }
  const when = n.inDays === 0 ? "" : n.inDays === 1 ? "tomorrow " : `${DAY_NAMES.en[n.day]} `;
  return `${when}from ${t}`;
}
