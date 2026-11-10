// Parsing admin list filters from the address bar. Pure, so the admin parses
// them itself and sends the result to the API.
import { FEEDBACK_STATUSES, SENTIMENTS, type FeedbackStatus, type Sentiment } from "./validation";
import { SUBSCRIBER_STATUSES, type SubscriberStatus } from "./types/email";
import { INQUIRY_KINDS, INQUIRY_STATUSES, type InquiryKind, type InquiryStatus } from "./types/content";
import { isLocale } from "./i18n/config";

export const PAGE_SIZE = 20;

export type FeedbackFilters = {
  q?: string;
  status?: FeedbackStatus;
  category?: string; // category id or "none"
  sentiment?: Sentiment;
  starred?: boolean;
  sort?: "newest" | "oldest" | "lowest" | "highest";
  page: number;
};

type RawParams = Record<string, string | string[] | undefined>;

export function parseFilters(params: RawParams): FeedbackFilters {
  const one = (k: string) => {
    const v = params[k];
    return (Array.isArray(v) ? v[0] : v) || undefined;
  };
  const status = one("status") as FeedbackStatus | undefined;
  const sentiment = one("sentiment") as Sentiment | undefined;
  const sort = one("sort") as FeedbackFilters["sort"];
  return {
    q: one("q")?.slice(0, 100),
    status: status && FEEDBACK_STATUSES.includes(status) ? status : undefined,
    category: one("category"),
    sentiment: sentiment && SENTIMENTS.includes(sentiment) ? sentiment : undefined,
    starred: one("starred") === "1" || undefined,
    sort: sort && ["newest", "oldest", "lowest", "highest"].includes(sort) ? sort : "newest",
    page: Math.max(1, Number(one("page")) || 1),
  };
}

export const SUBSCRIBER_PAGE_SIZE = 50;

export type SubscriberFilters = { q?: string; status?: SubscriberStatus; tag?: string; locale?: string; page: number };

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
  };
}

export const INQUIRY_PAGE_SIZE = 25;

export type InquiryFilters = { q?: string; status?: InquiryStatus | "open" | "all"; kind?: InquiryKind; starred?: boolean; page: number };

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
  };
}
