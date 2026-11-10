import { after } from "@api/core/context";
import { z } from "zod";
import { getSiteName } from "@api/lib/content/site-name";
import { inquiryRepo } from "@api/lib/db";
import { COFFEE_PROCESSES, type Inquiry } from "@api/lib/db/content-entities";
import { sendInquiryReply } from "@api/lib/email/inquiry-reply";
import { signup } from "@api/lib/email/subscribers";
import { getDictionary } from "@api/lib/i18n";
import { LOCALES } from "@eset/shared/i18n/config";
import { buildConfirmation } from "@api/lib/inquiry/confirmation";
import { contactDetails, formatSlot, meetingDetails, quoteDetails, readDetails, sampleDetails, tzCity } from "@eset/shared/inquiry/details";
import {
  ADDIS_TZ,
  BUYER_ROLES,
  CALL_METHODS,
  CALL_TOPICS,
  CERTIFICATIONS,
  COUNTRY_CODES,
  GRADES,
  INCOTERMS,
  NEEDS_PHONE,
  NEEDS_PORT,
  NO_POSTCODE,
  PACKAGING,
  PAYMENT_TERMS,
  QTY_UNITS,
  SAMPLE_SIZES,
  countryName,
  formatQuantity,
  incotermPlace,
} from "@eset/shared/inquiry/options";
import en from "@eset/shared/i18n/dictionaries/en";
import { defaultFrom, deliver } from "@api/lib/mail";

/** Error codes per field; the form shows the matching sentence from contact.errors. */
export type FieldErrors = Record<string, string>;

export type InquiryState =
  | {
      ok?: boolean;
      error?: "invalid" | "server";
      fieldErrors?: FieldErrors;
      /** The thank-you text, the same as the confirmation email. */
      done?: { heading: string; body: string; email: string };
    }
  | undefined;

// ---------- Input, one shape per request type ----------

const text = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((v) => (v ? v : undefined));
const req = (max: number) => z.string().trim().min(1, "required").max(max);
/** An optional choice: an empty select or radio means "not given". */
const optEnum = <T extends readonly [string, ...string[]]>(vals: T) =>
  z.preprocess((v) => (v === "" || v == null ? undefined : v), z.enum(vals).optional());
const PHONE = /^\+?[\d\s().-]{6,40}$/;
const phone = z
  .string()
  .trim()
  .max(40)
  .refine((v) => PHONE.test(v) && v.replace(/\D/g, "").length >= 6, "phone");
const list = <T extends z.ZodType>(item: T, max: number) => z.array(item).max(max).default([]);

const shared = {
  name: z.string().trim().min(2, "name").max(120, "name"),
  email: z.email("email").max(160, "email"),
  company: text(160),
  locale: z.enum(LOCALES).default("en"),
  // Opt-in to the newsletter (an unticked box by default; double opt-in follows).
  newsletter: z
    .string()
    .optional()
    .transform((v) => v === "on" || v === "1"),
  // Honeypot: real visitors never see or fill this.
  website: z.string().max(0).optional(),
};

const coffee = {
  lots: list(z.string().regex(/^[A-Za-z0-9-]{2,40}$/), 30),
  regions: list(z.string().regex(/^[a-z0-9-]{2,60}$/), 20),
  processes: list(z.enum(COFFEE_PROCESSES), 10),
  grades: list(z.enum(GRADES), 10),
  lookingFor: text(600),
};
type CoffeeIn = { lots: string[]; regions: string[]; processes: string[]; grades: string[]; lookingFor?: string };
const hasCoffee = (v: CoffeeIn) => v.lots.length + v.regions.length + v.processes.length + v.grades.length > 0 || !!v.lookingFor;

const sampleIn = z
  .object({
    kind: z.literal("sample"),
    ...shared,
    company: req(160),
    role: optEnum(BUYER_ROLES),
    ...coffee,
    street: req(160),
    street2: text(160),
    city: req(80),
    postcode: text(20),
    countryCode: z.enum(COUNTRY_CODES as [string, ...string[]], "choose"),
    phone,
    courierAccount: text(60),
    sampleSize: z.enum(SAMPLE_SIZES).default("200"),
    message: text(2000),
  })
  .superRefine((v, ctx) => {
    if (!hasCoffee(v)) ctx.addIssue({ code: "custom", path: ["lots"], message: "coffee" });
    if (!v.postcode && !NO_POSTCODE.has(v.countryCode)) ctx.addIssue({ code: "custom", path: ["postcode"], message: "required" });
  });

const quoteIn = z
  .object({
    kind: z.literal("quote"),
    ...shared,
    ...coffee,
    amount: z.coerce.number("number").positive("number").max(1_000_000, "number"),
    unit: z.enum(QTY_UNITS, "choose"),
    incoterm: z.enum(INCOTERMS, "choose"),
    port: text(120),
    window: z.string().regex(/^(\d{4}-\d{2}|flexible)$/, "choose"),
    packaging: optEnum(PACKAGING),
    certifications: list(z.enum(CERTIFICATIONS), 10),
    payment: optEnum(PAYMENT_TERMS),
    message: text(2000),
  })
  .superRefine((v, ctx) => {
    if (!hasCoffee(v)) ctx.addIssue({ code: "custom", path: ["lots"], message: "coffee" });
    if ((NEEDS_PORT as readonly string[]).includes(v.incoterm) && !v.port) ctx.addIssue({ code: "custom", path: ["port"], message: "port" });
  });

const contactIn = z.object({
  kind: z.literal("contact"),
  ...shared,
  subject: req(160),
  message: req(4000),
});

const meetingIn = z
  .object({
    kind: z.literal("meeting"),
    ...shared,
    topic: z.enum(CALL_TOPICS, "choose"),
    method: z.enum(CALL_METHODS, "choose"),
    timeZone: z.string().trim().min(1).max(64).default(ADDIS_TZ),
    // Filled-in slots only, as ISO instants in UTC (the browser converts from the buyer's time zone).
    slots: z.array(z.iso.datetime()).max(3).default([]),
    phone: z.preprocess((v) => (v === "" ? undefined : v), phone.optional()),
    message: text(1000),
  })
  .superRefine((v, ctx) => {
    if (v.slots.length < 2) ctx.addIssue({ code: "custom", path: ["slots"], message: "slots" });
    v.slots.forEach((s, i) => {
      if (new Date(s).getTime() < Date.now()) ctx.addIssue({ code: "custom", path: [`slot${i + 1}`], message: "slotPast" });
    });
    if ((NEEDS_PHONE as readonly string[]).includes(v.method) && !v.phone) ctx.addIssue({ code: "custom", path: ["phone"], message: "phone" });
  });

const schema = z.discriminatedUnion("kind", [sampleIn, quoteIn, contactIn, meetingIn]);
type Input = z.infer<typeof schema>;

/** Fields that can hold several values (checkbox groups). */
const MULTI = new Set(["lots", "regions", "processes", "grades", "certifications", "slots"]);
const KNOWN_CODES = new Set(["required", "name", "email", "phone", "coffee", "number", "port", "slotPast", "slots", "choose"]);

function readForm(form: FormData) {
  const out: Record<string, unknown> = {};
  for (const key of new Set(form.keys())) {
    const vals = form.getAll(key).map((v) => (typeof v === "string" ? v : ""));
    out[key] = MULTI.has(key) ? vals.flatMap((v) => v.split(",")).map((v) => v.trim()).filter(Boolean) : vals[0];
  }
  if (!["sample", "quote", "contact", "meeting"].includes(out.kind as string)) out.kind = "contact";
  return out;
}

// ---------- What we save ----------

function toRow(d: Input): Partial<Inquiry> {
  const base = { kind: d.kind, name: d.name, email: d.email, company: d.company ?? null, locale: d.locale, status: "new" as const };
  switch (d.kind) {
    case "sample": {
      const country = countryName(d.countryCode, "en");
      return {
        ...base,
        phone: d.phone,
        country,
        destination: d.city,
        lots: d.lots,
        message: d.message ?? null,
        details: sampleDetails.parse({
          role: d.role,
          profile: { regions: d.regions, processes: d.processes, grades: d.grades, text: d.lookingFor },
          address: { street: d.street, street2: d.street2, city: d.city, postcode: d.postcode, countryCode: d.countryCode, country },
          courierAccount: d.courierAccount,
          sampleSize: d.sampleSize,
        }),
      };
    }
    case "quote": {
      // Stored in English for the admin list; the buyer's email uses their language.
      const quantity = formatQuantity(d.amount, d.unit, en.contact.qty);
      return {
        ...base,
        lots: d.lots,
        destination: d.port ?? null,
        volume: quantity,
        quantity,
        incoterm: d.incoterm,
        message: d.message ?? null,
        details: quoteDetails.parse({
          profile: { regions: d.regions, processes: d.processes, grades: d.grades, text: d.lookingFor },
          quantity: { amount: d.amount, unit: d.unit },
          incoterm: d.incoterm,
          port: d.port,
          window: d.window,
          packaging: d.packaging,
          certifications: d.certifications,
          payment: d.payment,
        }),
      };
    }
    case "contact":
      return { ...base, message: d.message, details: contactDetails.parse({ subject: d.subject }) };
    case "meeting":
      return {
        ...base,
        phone: d.phone || null,
        message: d.message ?? null,
        details: meetingDetails.parse({ topic: d.topic, method: d.method, timeZone: d.timeZone, slots: d.slots }),
      };
  }
}

export async function submitInquiry(_: InquiryState, form: FormData): Promise<InquiryState> {
  const parsed = schema.safeParse(readForm(form));
  if (!parsed.success) {
    const fieldErrors: FieldErrors = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? "form");
      if (!fieldErrors[key]) fieldErrors[key] = KNOWN_CODES.has(issue.message) ? issue.message : "required";
    }
    return { error: "invalid", fieldErrors };
  }

  const { website, newsletter } = parsed.data;
  if (website) return { ok: true };
  const data = parsed.data;

  try {
    const repo = await inquiryRepo();
    const saved = await repo.save(repo.create(toRow(data)));
    const [t, siteName] = await Promise.all([getDictionary(data.locale), getSiteName(data.locale)]);
    const done = await buildConfirmation(saved, data.locale, t, siteName);
    // Emails go out after the response, so the buyer never waits on them.
    after(async () => {
      // The buyer's "we received your request" email first, then the team alert.
      await sendInquiryReply(saved).catch((e) => console.error("[inquiry] confirmation email failed", e));
      await notifyTeam(saved).catch((e) => console.error("[inquiry] email failed", e));
      if (newsletter)
        await signup({
          email: data.email,
          name: data.name,
          company: data.company ?? null,
          country: saved.country,
          locale: data.locale,
          source: "inquiry",
          tags: ["buyer"],
          consentNote: `Ticked the box on the ${data.kind} request form`,
        }).catch((e) => console.error("[inquiry] newsletter sign-up failed", e));
    });
    return { ok: true, done: { heading: done.heading, body: done.body, email: data.email } };
  } catch (e) {
    console.error("[inquiry] save failed", e);
    return { error: "server" };
  }
}

// ---------- Team alert ----------

/** Subject and "label: value" rows for the team, per request type. */
async function teamSummary(i: Inquiry): Promise<{ subject: string; rows: [string, string | null | undefined][] }> {
  const siteName = await getSiteName();
  const o = en.contact.opt;
  const who = i.company ? `${i.name} · ${i.company}` : i.name;
  const p = readDetails(i);
  const common: [string, string | null][] = [
    ["Name", i.name],
    ["Company", i.company],
    ["Email", i.email],
  ];
  const lang: [string, string] = ["Language", i.locale];
  const lots: [string, string | null] = ["Lots", i.lots.join(", ") || null];
  const profile = (pr: { regions: string[]; processes: string[]; grades: string[]; text?: string }) =>
    [pr.regions.join(", "), pr.processes.join(", "), pr.grades.join(", "), pr.text].filter(Boolean).join(" · ") || null;

  switch (p.kind) {
    case "sample": {
      const a = p.d.address;
      const what = i.lots.length ? `${i.lots.length} ${i.lots.length === 1 ? "lot" : "lots"}` : "by profile";
      return {
        subject: `[${siteName}] Samples · ${what} → ${a.city}, ${a.countryCode} · ${who}`,
        rows: [
          ...common,
          ["Business", p.d.role ? o.role[p.d.role] : null],
          lots,
          ["Profile", profile(p.d.profile)],
          ["Sample size", o.size[p.d.sampleSize]],
          ["Courier account", p.d.courierAccount],
          ["Address", [a.street, a.street2, [a.postcode, a.city].filter(Boolean).join(" "), a.country].filter(Boolean).join(", ")],
          ["Phone", i.phone],
          lang,
        ],
      };
    }
    case "quote": {
      const d = p.d;
      const terms = incotermPlace(d.incoterm, d.port);
      return {
        subject: `[${siteName}] Price offer · ${i.quantity ?? ""} ${terms} · ${who}`,
        rows: [
          ...common,
          lots,
          ["Profile", profile(d.profile)],
          ["Quantity", i.quantity],
          ["Terms", terms],
          ["Shipment", d.window === "flexible" ? "Flexible / ASAP" : d.window],
          ["Packaging", d.packaging ? o.packaging[d.packaging] : null],
          ["Certifications", d.certifications.map((c) => o.cert[c]).join(", ") || null],
          ["Payment", d.payment ? o.payment[d.payment] : null],
          lang,
        ],
      };
    }
    case "meeting": {
      const d = p.d;
      const first = d.slots[0] ? `${formatSlot(d.slots[0], ADDIS_TZ)} Addis` : "";
      return {
        subject: `[${siteName}] Call · ${o.topic[d.topic]} via ${o.method[d.method]} · ${first} · ${who}`,
        rows: [
          ...common,
          ["Topic", o.topic[d.topic]],
          ["Method", o.method[d.method]],
          ["Phone", i.phone],
          ...d.slots.map(
            (s, n): [string, string] => [`Option ${n + 1}`, `${formatSlot(s, ADDIS_TZ)} Addis Ababa  (${formatSlot(s, d.timeZone)} ${tzCity(d.timeZone)})`],
          ),
          lang,
        ],
      };
    }
    case "contact":
      return { subject: `[${siteName}] Question · ${p.d.subject} · ${who}`, rows: [...common, ["Subject", p.d.subject], lang] };
    default:
      return {
        subject: `[${siteName}] ${i.kind}: ${who}`,
        rows: [...common, ["Phone", i.phone], ["Country", i.country], ["Destination", i.destination], ["Volume", i.volume], lots, lang],
      };
  }
}

/** Email alert to the team (INQUIRY_NOTIFY_TO, comma separated) through the shared mail transport. */
async function notifyTeam(i: Inquiry) {
  const to = process.env.INQUIRY_NOTIFY_TO;
  if (!to) return;
  const from = process.env.INQUIRY_NOTIFY_FROM || (await defaultFrom());
  const { subject, rows } = await teamSummary(i);
  const shown = rows.filter((r): r is [string, string] => !!r[1]);
  const esc = (s: string | null | undefined) =>
    (s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
  const site = process.env.NEXT_PUBLIC_SITE_URL ?? "";
  const html = `<h2>${esc(subject.replace(/^\[[^\]]*\]\s*/, ""))}</h2><table>${shown
    .map(([k, v]) => `<tr><td style="color:#6b7a74;padding:4px 16px 4px 0;vertical-align:top">${esc(k)}</td><td>${esc(v)}</td></tr>`)
    .join("")}</table>${i.message ? `<p style="white-space:pre-wrap">${esc(i.message)}</p>` : ""}${
    site ? `<p><a href="${site}/admin/inquiries/${i.id}">Open in admin</a></p>` : ""
  }`;
  const text = [subject, "", ...shown.map(([k, v]) => `${k}: ${v}`), "", i.message ?? "", site ? `Open in admin: ${site}/admin/inquiries/${i.id}` : ""]
    .join("\n")
    .trim();
  await deliver({
    from,
    to: to.split(",").map((t) => t.trim()).filter(Boolean),
    replyTo: i.email,
    subject,
    html,
    text,
  });
}
