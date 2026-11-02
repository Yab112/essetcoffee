import type { Inquiry } from "@/lib/db/content-entities";
import en from "@/lib/i18n/dictionaries/en";
import { formatMonth, formatSlot, readDetails } from "./details";
import { ADDIS_TZ, incotermPlace } from "./options";

const o = en.contact.opt;

/** One line for the admin list, e.g. "3 lots → Hamburg, DE · 200 g" or "Prices via Zoom · Tue 10 Nov, 14:00 Addis". */
export function inquirySummary(i: Pick<Inquiry, "kind" | "details" | "lots" | "country" | "destination" | "volume" | "quantity" | "message">): string {
  const p = readDetails(i);
  const lots = i.lots.length ? `${i.lots.length} ${i.lots.length === 1 ? "lot" : "lots"}` : "By profile";
  switch (p.kind) {
    case "sample":
      return `${lots} → ${p.d.address.city}, ${p.d.address.countryCode} · ${o.size[p.d.sampleSize]}`;
    case "quote":
      return [i.quantity, incotermPlace(p.d.incoterm, p.d.port), p.d.window === "flexible" ? "flexible" : formatMonth(p.d.window, "en-GB")]
        .filter(Boolean)
        .join(" · ");
    case "meeting": {
      const first = p.d.slots[0];
      return `${o.topic[p.d.topic]} via ${o.method[p.d.method]}${first ? ` · ${formatSlot(first, ADDIS_TZ)} Addis` : ""}`;
    }
    case "contact":
      return p.d.subject;
    default: {
      const where = [i.country, i.destination].filter(Boolean).join(" → ");
      return [where, i.volume].filter(Boolean).join(" · ") || (i.message ?? "").slice(0, 80) || "—";
    }
  }
}
