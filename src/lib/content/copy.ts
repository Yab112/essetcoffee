import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { settingRepo } from "@/lib/db";
import type { Locale } from "@/lib/i18n/config";

// Editable website text. Every text on the site starts from the translation
// files in code; anything edited in the admin (Website → Page text) is stored
// in the database as an override, per section and per language, and wins.
//
// Storage: one settings row per section, key "copy.<section>", value
//   { "<path inside the section>": { en?: string, ar?: string, zh?: string, am?: string } }
// e.g. key "copy.home", value { "heroTitle": { en: "…" }, "journey.0.title": { am: "…" } }

export const COPY_TAG = "copy";

/** Sections of text shown in the admin, in order, with what each covers. */
export const COPY_SECTIONS: { key: string; label: string; am: string; hint: string }[] = [
  { key: "home", label: "Home page", am: "መነሻ ገጽ", hint: "Hero, intro, offer, regions, journey, calendar, markets, roastery, journal, call to action" },
  { key: "bag", label: "Home: What’s in the bag (3D)", am: "በከረጢቱ ውስጥ", hint: "The 3D bag section on the home page: heading, the two switch labels, and each step’s title, text and callouts" },
  { key: "about", label: "About", am: "ስለ እኛ", hint: "Story, values, impact, team and office headings" },
  { key: "quality", label: "Quality & traceability", am: "ጥራት", hint: "Principles, grades, traceability, checks" },
  { key: "export", label: "How we export", am: "ኤክስፖርት", hint: "Key figures, route, steps, terms, documents, questions" },
  { key: "coffees", label: "Offer list", am: "ቡናዎች", hint: "Offer list page and lot pages" },
  { key: "origins", label: "Origins", am: "አካባቢዎች", hint: "Origins page and region pages" },
  { key: "journal", label: "Journal", am: "ዜናዎች", hint: "Journal page, timeline, meet-us box" },
  { key: "contact", label: "Contact", am: "አግኙን", hint: "Contact page and the request form" },
  { key: "meeting", label: "Book a meeting", am: "ስብሰባ", hint: "Meeting page: introduction, what to expect, calendar heading" },
  { key: "footer", label: "Footer", am: "ግርጌ", hint: "Footer text" },
  { key: "newsletter", label: "Newsletter", am: "ኢሜይል", hint: "Footer sign-up, confirm and unsubscribe pages, the footer of every email" },
  { key: "inquiryReply", label: "Request confirmation email", am: "የጥያቄ ማረጋገጫ ኢሜይል", hint: "The automatic email a buyer gets right after sending the request form" },
  { key: "nav", label: "Menu", am: "ምናሌ", hint: "Menu items and header buttons" },
  { key: "meta", label: "Site name & search", am: "ስም", hint: "Site name, tagline and the description search engines show" },
  { key: "common", label: "Common labels", am: "የጋራ", hint: "Small labels used across pages" },
  { key: "notFound", label: "Page not found", am: "አልተገኘም", hint: "The 404 page" },
];

export type CopyOverrides = Record<string, Record<string, Partial<Record<Locale, string>>>>;

/** All text overrides, by section. Cached; approving a text change refreshes it. */
export async function getCopyOverrides(): Promise<CopyOverrides> {
  "use cache";
  cacheLife("max");
  cacheTag(COPY_TAG);
  const rows = await (await settingRepo()).createQueryBuilder("s").where("s.key LIKE 'copy.%'").getMany();
  return Object.fromEntries(rows.map((r) => [r.key.slice(5), (r.value ?? {}) as CopyOverrides[string]]));
}

function setPath(obj: Record<string, unknown>, path: string[], value: string) {
  let cur: unknown = obj;
  for (let i = 0; i < path.length - 1; i++) {
    const next = (cur as Record<string, unknown>)?.[path[i]];
    if (next == null || typeof next !== "object") return; // path no longer exists in code
    cur = next;
  }
  const last = path[path.length - 1];
  if (cur && typeof cur === "object" && typeof (cur as Record<string, unknown>)[last] === "string") (cur as Record<string, unknown>)[last] = value;
}

/** The dictionary for `locale` with the admin's text applied on top. */
export function applyCopy<T extends object>(dict: T, overrides: CopyOverrides, locale: Locale): T {
  if (!Object.keys(overrides).length) return dict;
  const out = structuredClone(dict) as Record<string, unknown>;
  for (const [section, fields] of Object.entries(overrides)) {
    if (!(section in out)) continue;
    for (const [path, byLocale] of Object.entries(fields)) {
      const v = byLocale[locale];
      if (typeof v === "string" && v.trim()) setPath(out, [section, ...path.split(".")], v);
    }
  }
  return out as T;
}

/** Every editable text in a section as [path, value], walking nested objects and lists. */
export function flattenSection(node: unknown, prefix = ""): [string, string][] {
  if (typeof node === "string") return [[prefix, node]];
  if (Array.isArray(node)) return node.flatMap((x, i) => flattenSection(x, prefix ? `${prefix}.${i}` : String(i)));
  if (node && typeof node === "object")
    return Object.entries(node).flatMap(([k, v]) => flattenSection(v, prefix ? `${prefix}.${k}` : k));
  return [];
}
