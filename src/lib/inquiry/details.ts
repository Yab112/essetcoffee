import { z } from "zod";
import type { Inquiry } from "@/lib/db/content-entities";
import {
  BUYER_ROLES,
  CALL_METHODS,
  CALL_TOPICS,
  CERTIFICATIONS,
  GRADES,
  INCOTERMS,
  PACKAGING,
  PAYMENT_TERMS,
  QTY_UNITS,
  SAMPLE_SIZES,
} from "./options";

// The type-specific answers of a request, stored in inquiries.details (jsonb).
// One shape per kind, validated on save and again on read (old rows have no
// details at all, and a bad row must never break the admin).

const short = (max: number) => z.string().trim().max(max);
const opt = (max: number) => short(max).optional();

export const profileSchema = z.object({
  regions: z.array(short(60)).max(20).default([]),
  processes: z.array(short(30)).max(10).default([]),
  grades: z.array(z.enum(GRADES)).max(10).default([]),
  text: opt(600),
});
export type Profile = z.infer<typeof profileSchema>;

export const addressSchema = z.object({
  street: short(160),
  street2: opt(160),
  city: short(80),
  postcode: opt(20),
  countryCode: z.string().regex(/^[A-Z]{2}$/),
  country: short(80),
});
export type Address = z.infer<typeof addressSchema>;

export const sampleDetails = z.object({
  role: z.enum(BUYER_ROLES).optional(),
  profile: profileSchema,
  address: addressSchema,
  courierAccount: opt(60),
  sampleSize: z.enum(SAMPLE_SIZES).default("200"),
});

export const quoteDetails = z.object({
  profile: profileSchema,
  quantity: z.object({ amount: z.number().positive().max(1_000_000), unit: z.enum(QTY_UNITS) }),
  incoterm: z.enum(INCOTERMS),
  port: opt(120),
  /** "2027-03" for a month, or "flexible". */
  window: z.string().regex(/^(\d{4}-\d{2}|flexible)$/),
  packaging: z.enum(PACKAGING).optional(),
  certifications: z.array(z.enum(CERTIFICATIONS)).max(10).default([]),
  payment: z.enum(PAYMENT_TERMS).optional(),
});

export const contactDetails = z.object({ subject: short(160) });

export const meetingDetails = z.object({
  topic: z.enum(CALL_TOPICS),
  method: z.enum(CALL_METHODS),
  /** The buyer's IANA time zone, read from their browser. */
  timeZone: short(64),
  /** Preferred start times, ISO in UTC. */
  slots: z.array(z.iso.datetime()).min(1).max(3),
});

export type SampleDetails = z.infer<typeof sampleDetails>;
export type QuoteDetails = z.infer<typeof quoteDetails>;
export type ContactDetails = z.infer<typeof contactDetails>;
export type MeetingDetails = z.infer<typeof meetingDetails>;

export type ParsedDetails =
  | { kind: "sample"; d: SampleDetails }
  | { kind: "quote"; d: QuoteDetails }
  | { kind: "contact"; d: ContactDetails }
  | { kind: "meeting"; d: MeetingDetails }
  | { kind: "legacy"; d: null };

/** The details of a saved request, checked against its kind; "legacy" for old rows. */
export function readDetails(i: Pick<Inquiry, "kind" | "details">): ParsedDetails {
  const raw = i.details;
  if (!raw) return { kind: "legacy", d: null };
  const pick = () => {
    switch (i.kind) {
      case "sample": {
        const r = sampleDetails.safeParse(raw);
        return r.success ? ({ kind: "sample", d: r.data } as const) : null;
      }
      case "quote": {
        const r = quoteDetails.safeParse(raw);
        return r.success ? ({ kind: "quote", d: r.data } as const) : null;
      }
      case "contact": {
        const r = contactDetails.safeParse(raw);
        return r.success ? ({ kind: "contact", d: r.data } as const) : null;
      }
      case "meeting": {
        const r = meetingDetails.safeParse(raw);
        return r.success ? ({ kind: "meeting", d: r.data } as const) : null;
      }
    }
  };
  return pick() ?? { kind: "legacy", d: null };
}

/** Format an instant in a time zone, e.g. "Tue 10 Nov, 14:00". */
export function formatSlot(iso: string, timeZone: string, locale = "en-GB") {
  try {
    return new Intl.DateTimeFormat(locale === "zh" ? "zh-Hans" : locale, {
      timeZone,
      weekday: "short",
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

/** "March 2027" for "2027-03"; null for "flexible" (callers show their own word). */
export function formatMonth(window: string, locale = "en") {
  const m = /^(\d{4})-(\d{2})$/.exec(window);
  if (!m) return null;
  return new Intl.DateTimeFormat(locale === "zh" ? "zh-Hans" : locale, { month: "long", year: "numeric", timeZone: "UTC" }).format(
    new Date(Date.UTC(+m[1], +m[2] - 1, 1)),
  );
}

/** Short time-zone label, e.g. "Europe/Berlin" → "Berlin". */
export const tzCity = (tz: string) => tz.split("/").pop()?.replaceAll("_", " ") ?? tz;
