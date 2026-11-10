import type { Inquiry } from "@api/lib/db/content-entities";
import { getCoffees } from "@api/lib/data/site";
import type { Dictionary } from "@eset/shared/i18n/dictionaries/en";
import { tr, type Locale } from "@eset/shared/i18n/config";
import { formatMonth, formatSlot, readDetails, tzCity, type ParsedDetails, type Profile } from "@eset/shared/inquiry/details";
import { countryName, formatQuantity, incotermPlace, intlLocale } from "@eset/shared/inquiry/options";

// What we tell the buyer right after a request: one wording per request type,
// filled in with what they asked for. Used for the confirmation email and for
// the thank-you text on the page, so both always say the same thing.

export type InquiryLike = Pick<
  Inquiry,
  "id" | "kind" | "name" | "company" | "email" | "phone" | "country" | "destination" | "volume" | "lots" | "locale" | "details" | "incoterm" | "quantity" | "message"
>;

/** Strip characters the email text renderer treats as formatting, from buyer-typed values. */
export const plain = (s: string) => s.replace(/[*_[\]()`{}]/g, "").trim();

export type Confirmation = {
  subject: string;
  preheader: string;
  heading: string;
  body: string;
  /** Lots the buyer named, resolved to the current offer (unknown codes keep just the code). */
  lots: { code: string; name: string | null; slug: string | null }[];
  /** "Label: value" lines restating the request. */
  facts: [string, string][];
  /** Delivery address lines (samples only). */
  address: string[];
  /** The buyer's own question (general questions only). */
  question: { subject: string; message: string } | null;
  parsed: ParsedDetails;
};

export async function buildConfirmation(inq: InquiryLike, locale: Locale, t: Dictionary, siteName: string): Promise<Confirmation> {
  const r = t.inquiryReply;
  const o = t.contact.opt;
  const il = intlLocale(locale);
  const parsed = readDetails(inq);
  const firstName = plain(inq.name).split(/\s+/)[0] || plain(inq.name);
  const and = (xs: string[]) => new Intl.ListFormat(il, { type: "conjunction" }).format(xs);
  const or = (xs: string[]) => new Intl.ListFormat(il, { type: "disjunction" }).format(xs);

  const coffees = inq.lots.length ? await getCoffees() : [];
  const lots = inq.lots.map((code) => {
    const c = coffees.find((x) => x.lotCode === code);
    return { code: plain(code), name: c ? plain(tr(c.name, locale) || code) : null, slug: c?.slug ?? null };
  });
  const lotNames = lots.map((l) => (l.name ? `${l.name} (${l.code})` : l.code));

  const profileText = (p: Profile) => {
    const regionNames = p.regions.map((slug) => {
      const c = coffees.find((x) => x.origin?.slug === slug);
      return c?.origin ? tr(c.origin.name, locale) || slug : slug.charAt(0).toUpperCase() + slug.slice(1);
    });
    const processes = p.processes.map((x) => t.process[x as keyof Dictionary["process"]] ?? x);
    return [regionNames.join(", "), processes.join(", "), p.grades.join(", "), p.text ? plain(p.text) : ""].filter(Boolean).join(" · ");
  };

  const vars: Record<string, string> = { name: firstName, site: siteName };
  const facts: [string, string][] = [];
  const address: string[] = [];
  let question: Confirmation["question"] = null;
  let template = r.contact;

  if (parsed.kind === "sample") {
    const d = parsed.d;
    template = r.sample;
    const profile = profileText(d.profile);
    vars.lots = lotNames.length ? and(lotNames) : r.matching;
    vars.place = `${plain(d.address.city)}, ${countryName(d.address.countryCode, locale)}`;
    if (profile) facts.push([r.labels.profile, profile]);
    facts.push([r.labels.size, o.size[d.sampleSize]]);
    if (d.courierAccount) facts.push([r.labels.courier, plain(d.courierAccount)]);
    address.push(
      ...[plain(inq.name), inq.company ? plain(inq.company) : "", plain(d.address.street), d.address.street2 ? plain(d.address.street2) : ""].filter(Boolean),
      [d.address.postcode ? plain(d.address.postcode) : "", plain(d.address.city)].filter(Boolean).join(" "),
      countryName(d.address.countryCode, locale),
      inq.phone ? plain(inq.phone) : "",
    );
  } else if (parsed.kind === "quote") {
    const d = parsed.d;
    template = r.quote;
    const quantity = formatQuantity(d.quantity.amount, d.quantity.unit, t.contact.qty);
    // FOB and FCA have a fixed place (Djibouti, Addis Ababa), named in the buyer's language.
    const terms = d.incoterm === "FOB" || d.incoterm === "FCA" ? o.incoterm[d.incoterm] : incotermPlace(d.incoterm, d.port ? plain(d.port) : null);
    vars.quantity = quantity;
    vars.terms = terms;
    const profile = profileText(d.profile);
    if (profile) facts.push([r.labels.profile, profile]);
    facts.push([r.labels.quantity, quantity], [r.labels.terms, terms]);
    facts.push([r.labels.window, formatMonth(d.window, locale) ?? t.contact.windowFlexible]);
    if (d.packaging) facts.push([r.labels.packaging, o.packaging[d.packaging]]);
    if (d.certifications.length) facts.push([r.labels.certifications, d.certifications.map((c) => o.cert[c]).join(", ")]);
    if (d.payment) facts.push([r.labels.payment, o.payment[d.payment]]);
  } else if (parsed.kind === "meeting") {
    const d = parsed.d;
    template = r.meeting;
    const slots = d.slots.map((s) => formatSlot(s, d.timeZone, il));
    vars.topic = o.topic[d.topic];
    vars.method = o.method[d.method];
    vars.slots = `${or(slots)} ${r.tzSuffix.replaceAll("{tz}", tzCity(d.timeZone))}`;
    facts.push([r.labels.topic, o.topic[d.topic]], [r.labels.method, o.method[d.method]]);
    if (inq.phone && (d.method === "whatsapp" || d.method === "phone")) facts.push([r.labels.phone, plain(inq.phone)]);
  } else if (parsed.kind === "contact") {
    question = { subject: plain(parsed.d.subject), message: plain(inq.message ?? "") };
  } else {
    // Requests sent before the forms had their own fields: restate what we have.
    if (inq.volume) facts.push([r.labels.volume, plain(inq.volume)]);
    if (inq.destination) facts.push([r.labels.destination, plain(inq.destination)]);
    if (inq.phone) facts.push([r.labels.phone, plain(inq.phone)]);
  }

  const fill = (s: string) => s.replace(/\{(\w+)\}/g, (m, k: string) => vars[k] ?? m);
  return {
    subject: fill(template.subject),
    preheader: fill(template.preheader),
    heading: fill(template.heading),
    body: fill(template.body),
    lots,
    facts,
    address: address.filter(Boolean),
    question,
    parsed,
  };
}
