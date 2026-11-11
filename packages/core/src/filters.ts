// Parsing admin list filters from the address bar. Pure, so the admin parses
// them itself and sends the result to the API.
import { FEEDBACK_STATUSES, SENTIMENTS, type FeedbackStatus, type Sentiment } from "./feedback-status";
import { VISIT_TYPES, type VisitType } from "./questions";
import { SUBSCRIBER_STATUSES, type SubscriberStatus } from "./types/email";
import { INQUIRY_KINDS, INQUIRY_STATUSES, type InquiryKind, type InquiryStatus } from "./types/content";
import { isLocale } from "./i18n/config";

export const PAGE_SIZE = 20;

/** Rows per page the admin lists offer (the "Rows per page" control). */
export const PER_PAGE_OPTIONS = [10, 20, 50, 100] as const;

/** A rows-per-page value from the address bar, or `fallback` when it's missing or not one we offer. */
export function parsePerPage(v: unknown, fallback: number): number {
  const n = Number(Array.isArray(v) ? v[0] : v);
  return (PER_PAGE_OPTIONS as readonly number[]).includes(n) ? n : fallback;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DAY = /^\d{4}-\d{2}-\d{2}$/;

export const FEEDBACK_SORTS = ["newest", "oldest", "lowest", "highest"] as const;

export type FeedbackFilters = {
  q?: string;
  status?: FeedbackStatus;
  category?: string; // category id or "none"
  sentiment?: Sentiment;
  starred?: boolean;
  /** Branch id, or "none" for responses without a table code. */
  branch?: string;
  /** Room/area id. */
  area?: string;
  /** Table id. */
  table?: string;
  /** Visit type, or "none" for responses that didn't say. */
  visit?: VisitType | "none";
  /** Average score rounded to a whole number, from smin to smax (1–5). */
  smin?: number;
  smax?: number;
  /** Submitted on or after / on or before this day (YYYY-MM-DD, café time). */
  from?: string;
  to?: string;
  sort?: (typeof FEEDBACK_SORTS)[number];
  page: number;
  /** Rows per page (PER_PAGE_OPTIONS); PAGE_SIZE when left out. */
  per?: number;
};

type RawParams = Record<string, string | string[] | undefined>;

const validDay = (v: string | undefined) => (v && DAY.test(v) && !Number.isNaN(Date.parse(v)) ? v : undefined);
const wholeScore = (v: string | undefined) => {
  const n = Number(v);
  return v && Number.isInteger(n) && n >= 1 && n <= 5 ? n : undefined;
};

export function parseFilters(params: RawParams): FeedbackFilters {
  const one = (k: string) => {
    const v = params[k];
    return (Array.isArray(v) ? v[0] : v) || undefined;
  };
  const id = (k: string) => {
    const v = one(k);
    return v && UUID.test(v) ? v.toLowerCase() : undefined;
  };
  const status = one("status") as FeedbackStatus | undefined;
  const sentiment = one("sentiment") as Sentiment | undefined;
  const sort = one("sort") as FeedbackFilters["sort"];
  const branch = one("branch") === "none" ? "none" : id("branch");
  const visit = one("visit");
  let smin = wholeScore(one("smin"));
  let smax = wholeScore(one("smax"));
  if (smin && smax && smin > smax) [smin, smax] = [smax, smin];
  let from = validDay(one("from"));
  let to = validDay(one("to"));
  if (from && to && from > to) [from, to] = [to, from];
  return {
    q: one("q")?.slice(0, 100),
    status: status && FEEDBACK_STATUSES.includes(status) ? status : undefined,
    category: one("category") === "none" ? "none" : id("category"),
    sentiment: sentiment && SENTIMENTS.includes(sentiment) ? sentiment : undefined,
    starred: one("starred") === "1" || undefined,
    branch,
    // a room or table needs a real branch, not "none"
    area: branch === "none" ? undefined : id("area"),
    table: branch === "none" ? undefined : id("table"),
    visit: visit === "none" || (visit && (VISIT_TYPES as readonly string[]).includes(visit)) ? (visit as VisitType | "none") : undefined,
    // 1 and 5 are the ends of the scale: no limit
    smin: smin === 1 ? undefined : smin,
    smax: smax === 5 ? undefined : smax,
    from,
    to,
    sort: sort && FEEDBACK_SORTS.includes(sort) ? sort : "newest",
    page: Math.max(1, Number(one("page")) || 1),
    per: parsePerPage(one("per"), PAGE_SIZE),
  };
}

/** True when anything beyond the status tab narrows the list. */
export function hasFeedbackFilters(f: FeedbackFilters) {
  return !!(f.q || f.category || f.sentiment || f.starred || f.branch || f.area || f.table || f.visit || f.smin || f.smax || f.from || f.to);
}

/**
 * The filters as an address-bar query (no leading "?"), in a fixed order.
 * Defaults are left out, and the page too unless `page` is true.
 */
export function feedbackQuery(f: Partial<FeedbackFilters>, { page = false } = {}) {
  const qs = new URLSearchParams();
  const put = (k: string, v: string | number | undefined) => {
    if (v !== undefined && v !== "") qs.set(k, String(v));
  };
  put("status", f.status);
  put("q", f.q);
  put("branch", f.branch);
  put("area", f.area);
  put("table", f.table);
  put("visit", f.visit);
  put("category", f.category);
  put("sentiment", f.sentiment);
  put("smin", f.smin);
  put("smax", f.smax);
  put("from", f.from);
  put("to", f.to);
  if (f.starred) qs.set("starred", "1");
  if (f.sort && f.sort !== "newest") qs.set("sort", f.sort);
  if (f.per && f.per !== PAGE_SIZE) qs.set("per", String(f.per));
  if (page && f.page && f.page > 1) qs.set("page", String(f.page));
  return qs.toString();
}

export const SUBSCRIBER_PAGE_SIZE = 50;

export type SubscriberFilters = { q?: string; status?: SubscriberStatus; tag?: string; locale?: string; page: number; per?: number };

export function parseSubscriberFilters(params: Record<string, string | string[] | undefined>): SubscriberFilters {
  const one = (k: string) => {
    const v = params[k];
    return (Array.isArray(v) ? v[0] : v) || undefined;
  };
  const status = one("status") as SubscriberStatus | undefined;
  const locale = one("locale");
  return {
    q: one("q")?.trim().slice(0, 100) || undefined,
    status: status && SUBSCRIBER_STATUSES.includes(status) ? status : undefined,
    tag: one("tag")?.slice(0, 40),
    locale: isLocale(locale) ? locale : undefined,
    page: Math.max(1, Number(one("page")) || 1),
    per: parsePerPage(one("per"), SUBSCRIBER_PAGE_SIZE),
  };
}

// One of PER_PAGE_OPTIONS, so the "Rows per page" control can show it.
export const INQUIRY_PAGE_SIZE = 20;

/** Audit log rows per page by default. */
export const AUDIT_PAGE_SIZE = 50;

export type InquiryFilters = { q?: string; status?: InquiryStatus | "open" | "all"; kind?: InquiryKind; starred?: boolean; page: number; per?: number };

export function parseInquiryFilters(params: Record<string, string | string[] | undefined>): InquiryFilters {
  const one = (k: string) => {
    const v = params[k];
    return (Array.isArray(v) ? v[0] : v) || undefined;
  };
  const status = one("status");
  const kind = one("kind");
  return {
    q: one("q")?.slice(0, 100),
    status:
      status === "open" || status === "all" ? status : status && (INQUIRY_STATUSES as readonly string[]).includes(status) ? (status as InquiryStatus) : undefined,
    kind: kind && (INQUIRY_KINDS as readonly string[]).includes(kind) ? (kind as InquiryKind) : undefined,
    starred: one("starred") === "1" || undefined,
    page: Math.max(1, Number(one("page")) || 1),
    per: parsePerPage(one("per"), INQUIRY_PAGE_SIZE),
  };
}
