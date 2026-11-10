"use client";

import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import { submitInquiry, type InquiryState } from "@/server/inquiry-submit";
import type { Locale } from "@eset/shared/i18n/config";
import type { Dictionary } from "@eset/shared/i18n/dictionaries/en";
import {
  ADDIS_TZ,
  BUYER_ROLES,
  CALL_METHODS,
  CALL_TOPICS,
  CERTIFICATIONS,
  GRADES,
  INCOTERMS,
  NEEDS_PHONE,
  NEEDS_PORT,
  NO_POSTCODE,
  PACKAGING,
  PAYMENT_TERMS,
  QTY_UNITS,
  SAMPLE_SIZES,
  intlLocale,
} from "@eset/shared/inquiry/options";
import { Arrow, ArrowUpRight, Check } from "./icons";
import { useTray } from "./sample-tray";

// The request form on the contact page. One purpose-built form per request
// type (samples, price offer, general question, call), sharing name, email
// and company so switching type keeps what was typed. Validation runs on blur
// and on submit (with a summary at the top); the server checks again.

type Kind = "sample" | "quote" | "contact" | "meeting";
const KINDS: Kind[] = ["sample", "quote", "contact", "meeting"];
const isKind = (v: string | null): v is Kind => !!v && (KINDS as string[]).includes(v);

export type LotOption = { code: string; name: string; process: string; grade: string; region: string };

type Copy = Dictionary["contact"];
type Vals = Record<string, string>;
type Sets = Record<"lots" | "regions" | "processes" | "grades" | "certifications", string[]>;
type Errs = Record<string, keyof Copy["errors"]>;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE = /^\+?[\d\s().-]{6,40}$/;
const validPhone = (v: string) => PHONE.test(v.trim()) && v.replace(/\D/g, "").length >= 6;

const INITIAL_VALS: Vals = {
  name: "",
  email: "",
  company: "",
  role: "",
  street: "",
  street2: "",
  city: "",
  postcode: "",
  countryCode: "",
  phone: "",
  courierAccount: "",
  sampleSize: "200",
  lookingFor: "",
  amount: "",
  unit: "bags",
  incoterm: "",
  port: "",
  window: "",
  packaging: "",
  payment: "",
  subject: "",
  message: "",
  topic: "",
  method: "",
  slot1: "",
  slot2: "",
  slot3: "",
};
const INITIAL_SETS: Sets = { lots: [], regions: [], processes: [], grades: [], certifications: [] };

/** The same rules as the server, so mistakes show before sending. */
function validate(kind: Kind, v: Vals, s: Sets, callForm: boolean): Errs {
  const e: Errs = {};
  if (v.name.trim().length < 2) e.name = "name";
  if (!EMAIL.test(v.email.trim())) e.email = "email";
  const hasCoffee = s.lots.length + s.regions.length + s.processes.length + s.grades.length > 0 || !!v.lookingFor.trim();
  if (kind === "sample") {
    if (!hasCoffee) e.lots = "coffee";
    if (!v.company.trim()) e.company = "required";
    if (!v.street.trim()) e.street = "required";
    if (!v.city.trim()) e.city = "required";
    if (!v.countryCode) e.countryCode = "choose";
    if (!v.postcode.trim() && !NO_POSTCODE.has(v.countryCode)) e.postcode = "required";
    if (!validPhone(v.phone)) e.phone = "phone";
  } else if (kind === "quote") {
    if (!hasCoffee) e.lots = "coffee";
    if (!(Number(v.amount) > 0)) e.amount = "number";
    if (!v.incoterm) e.incoterm = "choose";
    if ((NEEDS_PORT as readonly string[]).includes(v.incoterm) && !v.port.trim()) e.port = "port";
    if (!v.window) e.window = "choose";
  } else if (kind === "contact") {
    if (!v.subject.trim()) e.subject = "required";
    if (!v.message.trim()) e.message = "required";
  } else if (callForm) {
    if (!v.topic) e.topic = "choose";
    if (!v.method) e.method = "choose";
    const now = Date.now();
    for (const k of ["slot1", "slot2", "slot3"]) {
      if (v[k] && new Date(v[k]).getTime() < now) e[k] = "slotPast";
    }
    if (!v.slot1) e.slot1 = "required";
    if (!v.slot2) e.slot2 = "slots";
    if ((NEEDS_PHONE as readonly string[]).includes(v.method) && !validPhone(v.phone)) e.phone = "phone";
  }
  return e;
}

export function InquiryForm({
  locale,
  t,
  processLabels,
  newsletterLabel,
  offerHref,
  meetingHref,
  calendlyUrl,
  lotOptions,
  regions,
  countries,
}: {
  locale: Locale;
  t: Copy;
  processLabels: Record<string, string>;
  newsletterLabel?: string;
  offerHref: string;
  meetingHref: string;
  calendlyUrl: string | null;
  lotOptions: LotOption[];
  regions: { slug: string; name: string }[];
  countries: { code: string; name: string }[];
}) {
  const [state, formAction, pending] = useActionState<InquiryState, FormData>(submitInquiry, undefined);
  const [, startTransition] = useTransition();
  const tray = useTray();
  const [kind, setKind] = useState<Kind | null>(null);
  const [vals, setVals] = useState<Vals>(INITIAL_VALS);
  const [sets, setSets] = useState<Sets>(INITIAL_SETS);
  const [touched, setTouched] = useState<Set<string>>(new Set());
  const [submitted, setSubmitted] = useState(false);
  const [dismissed, setDismissed] = useState<InquiryState>(undefined);
  const [env, setEnv] = useState<{ tz: string; minSlot: string; months: { value: string; label: string }[] } | null>(null);
  const [calendlyOpen, setCalendlyOpen] = useState(false);
  const [callForm, setCallForm] = useState(!calendlyUrl);
  const summaryRef = useRef<HTMLDivElement>(null);
  const fromTray = useRef(new Set<string>());

  // On mount: the request type and lots from the URL (?type=, ?lots= or ?lot=),
  // and the buyer's time zone and the coming months, which only the browser knows.
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const type = q.get("type");
    const lots = [q.get("lots"), q.get("lot")]
      .flatMap((x) => (x ?? "").split(","))
      .map((l) => l.trim())
      .filter((l) => /^[A-Za-z0-9-]{2,40}$/.test(l))
      .slice(0, 12);
    const il = intlLocale(locale);
    const now = new Date();
    const months = Array.from({ length: 12 }, (_, i) => {
      const d = new Date(Date.UTC(now.getFullYear(), now.getMonth() + i, 1));
      return {
        value: `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`,
        label: new Intl.DateTimeFormat(il, { month: "long", year: "numeric", timeZone: "UTC" }).format(d),
      };
    });
    const pad = (n: number) => String(n).padStart(2, "0");
    const minSlot = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}T${pad(now.getHours())}:${pad(now.getMinutes())}`;
    /* eslint-disable react-hooks/set-state-in-effect -- one-time sync from the URL and the browser */
    setKind(isKind(type) ? type : "contact");
    if (lots.length) setSets((s) => ({ ...s, lots: [...new Set([...s.lots, ...lots])] }));
    setEnv({ tz: Intl.DateTimeFormat().resolvedOptions().timeZone || ADDIS_TZ, minSlot, months });
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [locale]);

  // Lots added to the sample tray (on the offer list) arrive pre-ticked.
  useEffect(() => {
    const fresh = tray.lots.filter((l) => !fromTray.current.has(l));
    if (!fresh.length) return;
    fresh.forEach((l) => fromTray.current.add(l));
    setSets((s) => ({ ...s, lots: [...new Set([...s.lots, ...fresh])] }));
  }, [tray.lots]);

  const done = state?.ok && state !== dismissed;
  useEffect(() => {
    if (done && kind === "sample") tray.clear();
    if (state?.error) summaryRef.current?.focus();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  const errors = kind ? validate(kind, vals, sets, callForm) : {};
  const serverErrs = (submitted && state !== dismissed && state?.fieldErrors) || {};
  const errOf = (name: string) => (submitted || touched.has(name) ? (errors[name] ?? serverErrs[name]) : undefined);

  const set = (name: string, value: string) => setVals((v) => ({ ...v, [name]: value }));
  const touch = (name: string) => setTouched((s) => (s.has(name) ? s : new Set(s).add(name)));
  const toggle = (group: keyof Sets, value: string) => {
    setSets((s) => ({ ...s, [group]: s[group].includes(value) ? s[group].filter((x) => x !== value) : [...s[group], value] }));
    if (group === "lots" && tray.lots.includes(value)) tray.toggle(value);
    touch(group);
  };

  const switchKind = (k: Kind) => {
    setKind(k);
    setSubmitted(false);
    setTouched(new Set());
    const url = new URL(window.location.href);
    url.searchParams.set("type", k);
    window.history.replaceState(window.history.state, "", url);
  };

  /** Props for a text input or select bound to `vals[name]`, with its error wiring. */
  const bind = (name: string) => {
    const err = errOf(name);
    return {
      id: `f-${name}`,
      name,
      value: vals[name],
      onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => set(name, e.target.value),
      onBlur: () => touch(name),
      "aria-invalid": err ? true : undefined,
      "aria-describedby": err ? `e-${name}` : undefined,
      error: err ? t.errors[err] : undefined,
    };
  };

  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!kind) return;
    setSubmitted(true);
    if (Object.keys(errors).length) {
      requestAnimationFrame(() => summaryRef.current?.focus());
      return;
    }
    const fd = new FormData(e.currentTarget);
    startTransition(() => formAction(fd));
  };

  if (done) {
    return (
      <div className="border-t border-forest pt-10 motion-safe:animate-[hero-in_.5s_var(--ease-out-soft)_both]" role="status">
        <p className="flex items-start gap-3 font-display text-display-sm">
          <Check className="mt-2 size-6 shrink-0 text-forest" />
          {state?.done?.heading ?? t.kinds[kind ?? "contact"]}
        </p>
        {state?.done && (
          <>
            <p className="mt-6 max-w-xl text-lead text-ink-soft">{state.done.body}</p>
            <p className="mt-4 text-sm text-ink-mute">{t.successSent.replace("{email}", state.done.email)}</p>
          </>
        )}
        <button
          type="button"
          className="link-static mt-10 text-sm"
          onClick={() => {
            setDismissed(state);
            setSubmitted(false);
            setTouched(new Set());
          }}
        >
          {t.another}
        </button>
      </div>
    );
  }

  const summary = submitted ? (Object.keys(errors).length ? errors : serverErrs) : {};
  const labelOf: Record<string, string> = {
    name: t.name,
    email: t.email,
    company: t.company,
    lots: t.lots,
    street: t.street,
    city: t.city,
    postcode: t.postcode,
    countryCode: t.country,
    phone: kind === "sample" ? t.courierPhone : t.callPhone,
    amount: t.quantity,
    unit: t.unit,
    incoterm: t.incoterm,
    port: t.port,
    window: t.window,
    subject: t.subject,
    message: t.message,
    topic: t.topic,
    method: t.method,
    slot1: t.slot.replace("{n}", "1"),
    slot2: t.slot.replace("{n}", "2"),
    slot3: t.slotOptional.replace("{n}", "3"),
    slots: t.slots,
  };
  const showFields = kind !== "meeting" || callForm;
  const tz = env?.tz ?? ADDIS_TZ;
  const slotsUtc = ["slot1", "slot2", "slot3"].map((k) => vals[k]).filter(Boolean).map((v) => new Date(v).toISOString());

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-10">
      <input type="hidden" name="locale" value={locale} />
      {kind && <input type="hidden" name="kind" value={kind} />}
      <div aria-hidden className="absolute -start-[9999px] h-0 overflow-hidden">
        <label>
          Website <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <fieldset>
        <legend className="eyebrow mb-4">{t.kindLabel}</legend>
        <div className="flex flex-wrap gap-2">
          {KINDS.map((k) => (
            <button key={k} type="button" className="chip h-10 px-4 text-sm" aria-pressed={kind === k} onClick={() => switchKind(k)}>
              {t.kinds[k]}
            </button>
          ))}
        </div>
      </fieldset>

      {!kind ? (
        <div className="min-h-[28rem]" aria-hidden />
      ) : (
        <div key={kind} className="space-y-10 motion-safe:animate-[hero-in_.45s_var(--ease-out-soft)_both]">
          <p className="max-w-xl border-s-2 border-forest ps-4 text-ink-soft">{t.next[kind]}</p>

          {Object.keys(summary).length > 0 && (
            <div ref={summaryRef} tabIndex={-1} role="alert" className="border-s-2 border-cherry ps-4 outline-none">
              <p className="font-medium text-cherry">{t.errors.summary}</p>
              <ul className="mt-2 space-y-1 text-sm">
                {Object.entries(summary).map(([k, code]) => (
                  <li key={k}>
                    <a href={`#f-${k}`} className="link-static text-ink">
                      {labelOf[k] ?? k}
                    </a>
                    <span className="text-ink-soft">: {t.errors[code as keyof Copy["errors"]] ?? t.errors.required}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {kind === "meeting" && calendlyUrl && (
            <Calendly
              t={t}
              url={calendlyUrl}
              meetingHref={meetingHref}
              open={calendlyOpen}
              onOpen={() => setCalendlyOpen(true)}
              prefill={{ name: vals.name, email: vals.email }}
              callForm={callForm}
              onToggleForm={() => setCallForm((x) => !x)}
            />
          )}

          {(kind === "sample" || kind === "quote") && (
            <Section title={t.sections.coffee}>
              <LotPicker t={t} options={lotOptions} picked={sets.lots} onToggle={(c) => toggle("lots", c)} offerHref={offerHref} error={errOf("lots") ? t.errors.coffee : undefined} />
              <div className="mt-10">
                <p className="text-sm font-medium">{t.profileTitle}</p>
                <div className="mt-4 space-y-5">
                  <Chips legend={t.regions} name="regions" multi options={regions.map((r) => [r.slug, r.name])} selected={sets.regions} onPick={(v) => toggle("regions", v)} small />
                  <Chips
                    legend={t.processes}
                    name="processes"
                    multi
                    options={Object.entries(processLabels)}
                    selected={sets.processes}
                    onPick={(v) => toggle("processes", v)}
                    small
                  />
                  <Chips legend={t.grades} name="grades" multi options={GRADES.map((g) => [g, g])} selected={sets.grades} onPick={(v) => toggle("grades", v)} small />
                  <Input label={t.lookingFor} {...bind("lookingFor")} />
                </div>
              </div>
            </Section>
          )}

          {kind === "quote" && (
            <Section title={t.sections.order}>
              <div className="grid gap-x-8 gap-y-8 sm:grid-cols-2">
                <Input label={t.quantity} required type="number" inputMode="decimal" min={1} step="any" {...bind("amount")} />
                <Select label={t.unit} {...bind("unit")}>
                  {QTY_UNITS.map((u) => (
                    <option key={u} value={u}>
                      {t.opt.unit[u]}
                    </option>
                  ))}
                </Select>
                <div className="sm:col-span-2">
                  <Chips
                    legend={t.incoterm}
                    required
                    name="incoterm"
                    options={INCOTERMS.map((i) => [i, t.opt.incoterm[i]])}
                    selected={[vals.incoterm]}
                    onPick={(v) => {
                      set("incoterm", v);
                      touch("incoterm");
                    }}
                    error={errOf("incoterm") && t.errors[errOf("incoterm")!]}
                  />
                </div>
                <Input
                  label={t.port}
                  required={(NEEDS_PORT as readonly string[]).includes(vals.incoterm)}
                  hint={t.portHint}
                  autoComplete="off"
                  {...bind("port")}
                />
                <Select label={t.window} required {...bind("window")}>
                  <option value="">{t.windowChoose}</option>
                  <option value="flexible">{t.windowFlexible}</option>
                  {env?.months.map((m) => (
                    <option key={m.value} value={m.value}>
                      {m.label}
                    </option>
                  ))}
                </Select>
              </div>
            </Section>
          )}

          {kind === "meeting" && showFields && (
            <Section title={t.sections.call}>
              <div className="space-y-8">
                <Chips
                  legend={t.topic}
                  required
                  name="topic"
                  options={CALL_TOPICS.map((c) => [c, t.opt.topic[c]])}
                  selected={[vals.topic]}
                  onPick={(v) => {
                    set("topic", v);
                    touch("topic");
                  }}
                  error={errOf("topic") && t.errors[errOf("topic")!]}
                />
                <Chips
                  legend={t.method}
                  required
                  name="method"
                  options={CALL_METHODS.map((c) => [c, t.opt.method[c]])}
                  selected={[vals.method]}
                  onPick={(v) => {
                    set("method", v);
                    touch("method");
                  }}
                  error={errOf("method") && t.errors[errOf("method")!]}
                />
                {(NEEDS_PHONE as readonly string[]).includes(vals.method) && (
                  <Input label={t.callPhone} required type="tel" autoComplete="tel" hint={t.callPhoneHint} {...bind("phone")} />
                )}
                <fieldset>
                  <legend className="text-sm font-medium">
                    {t.slots}
                    <span className="text-cherry"> *</span>
                  </legend>
                  <p className="mt-1 text-xs text-ink-mute">{t.slotsHint.replace("{tz}", tz.replaceAll("_", " "))}</p>
                  <input type="hidden" name="timeZone" value={tz} />
                  {slotsUtc.map((s) => (
                    <input key={s} type="hidden" name="slots" value={s} />
                  ))}
                  <div className="mt-4 grid gap-x-8 gap-y-6 sm:grid-cols-3">
                    {(["slot1", "slot2", "slot3"] as const).map((k, i) => {
                      const b = bind(k);
                      return (
                        <Input
                          key={k}
                          label={(i < 2 ? t.slot : t.slotOptional).replace("{n}", String(i + 1))}
                          required={i < 2}
                          type="datetime-local"
                          min={env?.minSlot}
                          step={900}
                          hint={vals[k] && tz !== ADDIS_TZ ? t.addis.replace("{time}", addisTime(vals[k], locale)) : undefined}
                          {...b}
                          name={undefined}
                        />
                      );
                    })}
                  </div>
                </fieldset>
              </div>
            </Section>
          )}

          {showFields && (
            <Section title={kind === "contact" ? t.sections.question : t.sections.you}>
              <div className="grid gap-x-8 gap-y-8 sm:grid-cols-2">
                <Input label={t.name} required autoComplete="name" {...bind("name")} />
                <Input label={t.email} required type="email" autoComplete="email" inputMode="email" spellCheck={false} {...bind("email")} />
                <Input label={t.company} required={kind === "sample"} autoComplete="organization" {...bind("company")} />
                {kind === "contact" && <Input label={t.subject} required {...bind("subject")} />}
                {kind === "sample" && (
                  <div className="sm:col-span-2">
                    <Chips
                      legend={t.role}
                      name="role"
                      options={BUYER_ROLES.map((r) => [r, t.opt.role[r]])}
                      selected={[vals.role]}
                      onPick={(v) => set("role", vals.role === v ? "" : v)}
                    />
                  </div>
                )}
                {kind === "contact" && <TextArea className="sm:col-span-2" label={t.message} required rows={6} {...bind("message")} />}
              </div>
            </Section>
          )}

          {kind === "sample" && (
            <Section title={t.sections.address}>
              <div className="grid gap-x-8 gap-y-8 sm:grid-cols-2">
                <Input className="sm:col-span-2" label={t.street} required autoComplete="address-line1" {...bind("street")} />
                <Input className="sm:col-span-2" label={t.street2} autoComplete="address-line2" {...bind("street2")} />
                <Input label={t.city} required autoComplete="address-level2" {...bind("city")} />
                <Input
                  label={NO_POSTCODE.has(vals.countryCode) ? t.postcodeNone : t.postcode}
                  required={!NO_POSTCODE.has(vals.countryCode)}
                  autoComplete="postal-code"
                  {...bind("postcode")}
                />
                <Select label={t.country} required autoComplete="country" {...bind("countryCode")}>
                  <option value="">{t.countryChoose}</option>
                  {countries.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.name}
                    </option>
                  ))}
                </Select>
                <Input label={t.courierPhone} required type="tel" autoComplete="tel" hint={t.courierPhoneHint} {...bind("phone")} />
              </div>
            </Section>
          )}

          {(kind === "sample" || kind === "quote" || (kind === "meeting" && showFields)) && (
            <Section title={t.sections.extras}>
              <div className="space-y-8">
                {kind === "sample" && (
                  <>
                    <Chips
                      legend={t.sampleSize}
                      name="sampleSize"
                      options={SAMPLE_SIZES.map((s) => [s, t.opt.size[s]])}
                      selected={[vals.sampleSize]}
                      onPick={(v) => set("sampleSize", v)}
                    />
                    <Input label={t.courierAccount} hint={t.courierAccountHint} autoComplete="off" {...bind("courierAccount")} />
                  </>
                )}
                {kind === "quote" && (
                  <>
                    <Chips
                      legend={t.packaging}
                      name="packaging"
                      options={PACKAGING.map((p) => [p, t.opt.packaging[p]])}
                      selected={[vals.packaging]}
                      onPick={(v) => set("packaging", vals.packaging === v ? "" : v)}
                    />
                    <Chips
                      legend={t.certifications}
                      name="certifications"
                      multi
                      options={CERTIFICATIONS.map((c) => [c, t.opt.cert[c]])}
                      selected={sets.certifications}
                      onPick={(v) => toggle("certifications", v)}
                    />
                    <Chips
                      legend={t.payment}
                      name="payment"
                      options={PAYMENT_TERMS.map((p) => [p, t.opt.payment[p]])}
                      selected={[vals.payment]}
                      onPick={(v) => set("payment", vals.payment === v ? "" : v)}
                    />
                  </>
                )}
                <TextArea
                  label={kind === "meeting" ? t.callNote : t.notes}
                  placeholder={kind === "meeting" ? t.callNotePlaceholder : t.messagePlaceholder}
                  rows={kind === "meeting" ? 3 : 4}
                  maxLength={kind === "meeting" ? 1000 : 2000}
                  {...bind("message")}
                />
              </div>
            </Section>
          )}

          {showFields && (
            <>
              {newsletterLabel && (
                <label className="flex items-start gap-3 text-sm text-ink-soft">
                  <input type="checkbox" name="newsletter" className="mt-1 size-4 shrink-0 accent-forest" />
                  <span>{newsletterLabel}</span>
                </label>
              )}

              {state?.error === "server" && (
                <p role="alert" className="text-sm text-cherry">
                  {t.error}
                </p>
              )}

              <div className="flex flex-wrap items-center gap-6">
                <button type="submit" disabled={pending} className="btn btn-primary disabled:opacity-60">
                  {pending ? t.sending : t.submitBy[kind]} {!pending && <Arrow />}
                </button>
                <p className="text-xs text-ink-mute">{t.privacy}</p>
              </div>
            </>
          )}
        </div>
      )}
    </form>
  );
}

/** "Tue 10 Nov, 16:00" in Addis Ababa, for a datetime-local value in the browser's time zone. */
function addisTime(local: string, locale: string) {
  const d = new Date(local);
  if (Number.isNaN(d.getTime())) return "";
  return new Intl.DateTimeFormat(intlLocale(locale), {
    timeZone: ADDIS_TZ,
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}

// ---------- Pieces ----------

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="mb-6 border-b border-line pb-3 font-display text-2xl">{title}</h2>
      {children}
    </section>
  );
}

function Label({ text, required, htmlFor }: { text: string; required?: boolean; htmlFor?: string }) {
  return (
    <label htmlFor={htmlFor} className="text-sm font-medium">
      {text}
      {required && (
        <span className="text-cherry" aria-hidden>
          {" "}
          *
        </span>
      )}
    </label>
  );
}

function Help({ id, hint, error }: { id: string; hint?: string; error?: string }) {
  if (error)
    return (
      <p id={`e-${id}`} className="mt-2 text-sm text-cherry">
        {error}
      </p>
    );
  return hint ? <p className="mt-2 text-xs text-ink-mute">{hint}</p> : null;
}

type FieldBase = { label: string; hint?: string; error?: string; className?: string; id: string };

function Input({ label, hint, error, className = "", ...props }: FieldBase & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className={className}>
      <Label text={label} required={props.required} htmlFor={props.id} />
      <input {...props} className={`field ${error ? "border-cherry" : ""}`} />
      <Help id={props.id.slice(2)} hint={hint} error={error} />
    </div>
  );
}

function Select({ label, hint, error, className = "", children, ...props }: FieldBase & React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <div className={className}>
      <Label text={label} required={props.required} htmlFor={props.id} />
      <select {...props} className={`field ${error ? "border-cherry" : ""}`}>
        {children}
      </select>
      <Help id={props.id.slice(2)} hint={hint} error={error} />
    </div>
  );
}

function TextArea({ label, hint, error, className = "", ...props }: FieldBase & React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <div className={className}>
      <Label text={label} required={props.required} htmlFor={props.id} />
      <textarea {...props} className={`field resize-y ${error ? "border-cherry" : ""}`} />
      <Help id={props.id.slice(2)} hint={hint} error={error} />
    </div>
  );
}

/** Radio or checkbox choices drawn as pills (real inputs, so keyboards and screen readers get a normal group). */
function Chips({
  legend,
  name,
  options,
  selected,
  onPick,
  multi,
  required,
  error,
  small,
}: {
  legend: string;
  name: string;
  options: [string, string][];
  selected: string[];
  onPick: (v: string) => void;
  multi?: boolean;
  required?: boolean;
  error?: string | false;
  small?: boolean;
}) {
  return (
    <fieldset id={`f-${name}`} aria-invalid={error ? true : undefined} aria-describedby={error ? `e-${name}` : undefined}>
      <legend className={small ? "text-xs text-ink-mute" : "text-sm font-medium"}>
        {legend}
        {required && (
          <span className="text-cherry" aria-hidden>
            {" "}
            *
          </span>
        )}
      </legend>
      <div className="mt-3 flex flex-wrap gap-2">
        {options.map(([value, text]) => (
          <label
            key={value}
            className="chip cursor-pointer has-checked:border-forest has-checked:bg-forest has-checked:text-paper has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-forest"
          >
            <input
              type={multi ? "checkbox" : "radio"}
              name={name}
              value={value}
              checked={selected.includes(value)}
              onChange={() => onPick(value)}
              // Radios: clicking the picked one again clears an optional choice.
              onClick={!multi && selected.includes(value) ? () => onPick(value) : undefined}
              className="sr-only"
            />
            {text}
          </label>
        ))}
      </div>
      {error && (
        <p id={`e-${name}`} className="mt-2 text-sm text-cherry">
          {error}
        </p>
      )}
    </fieldset>
  );
}

function LotPicker({
  t,
  options,
  picked,
  onToggle,
  offerHref,
  error,
}: {
  t: Copy;
  options: LotOption[];
  picked: string[];
  onToggle: (code: string) => void;
  offerHref: string;
  error?: string;
}) {
  // Lots from a link or the tray that are no longer on the offer stay visible, so they can be unticked.
  const extra = picked.filter((c) => !options.some((o) => o.code === c));
  const rows: LotOption[] = [...options, ...extra.map((code) => ({ code, name: "", process: "", grade: "", region: "" }))];
  return (
    <fieldset id="f-lots" aria-invalid={error ? true : undefined} aria-describedby={error ? "e-lots" : undefined}>
      <legend className="text-sm font-medium">{t.lots}</legend>
      <p className="mt-1 text-xs text-ink-mute">
        {rows.length ? t.lotsHint : t.lotsNone}{" "}
        <a href={offerHref} className="link-static text-ink">
          {t.browse}
        </a>
      </p>
      {rows.length > 0 && (
        <ul className="mt-4 border-t border-line">
          {rows.map((o) => {
            const on = picked.includes(o.code);
            return (
              <li key={o.code} className="border-b border-line">
                <label className="flex cursor-pointer items-baseline gap-4 py-3 transition-colors hover:bg-forest-100/40">
                  <input type="checkbox" name="lots" value={o.code} checked={on} onChange={() => onToggle(o.code)} className="relative top-0.5 size-4 shrink-0 accent-forest" />
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium text-ink">{o.name || o.code}</span>
                    {(o.region || o.process) && (
                      <span className="block text-xs text-ink-mute">{[o.region, o.process, o.grade].filter(Boolean).join(" · ")}</span>
                    )}
                  </span>
                  <span dir="ltr" className="num shrink-0 text-xs text-ink-mute">
                    {o.code}
                  </span>
                </label>
              </li>
            );
          })}
        </ul>
      )}
      {error && (
        <p id="e-lots" className="mt-2 text-sm text-cherry">
          {error}
        </p>
      )}
    </fieldset>
  );
}

function Calendly({
  t,
  url,
  meetingHref,
  open,
  onOpen,
  prefill,
  callForm,
  onToggleForm,
}: {
  t: Copy;
  url: string;
  meetingHref: string;
  open: boolean;
  onOpen: () => void;
  prefill: { name: string; email: string };
  callForm: boolean;
  onToggleForm: () => void;
}) {
  const src = (() => {
    try {
      const u = new URL(url);
      u.searchParams.set("embed_type", "Inline");
      u.searchParams.set("hide_gdpr_banner", "1");
      // The same colours as the /meeting page embed.
      u.searchParams.set("background_color", "f5f0e7");
      u.searchParams.set("text_color", "15201b");
      u.searchParams.set("primary_color", "124234");
      u.searchParams.set("embed_domain", typeof window === "undefined" ? "" : window.location.hostname);
      if (prefill.name) u.searchParams.set("name", prefill.name);
      if (prefill.email) u.searchParams.set("email", prefill.email);
      return u.toString();
    } catch {
      return url;
    }
  })();
  if (callForm)
    return (
      <button type="button" className="link-static text-sm" onClick={onToggleForm}>
        {t.calendlyBack}
      </button>
    );
  return (
    <section>
      <h2 className="mb-3 border-b border-line pb-3 font-display text-2xl">{t.calendlyTitle}</h2>
      <p className="max-w-xl text-ink-soft">{t.calendlyBody}</p>
      {open ? (
        <iframe title={t.calendlyTitle} src={src} loading="lazy" className="mt-6 h-[46rem] w-full border border-line bg-[#fbf8f2] md:h-[44rem]" />
      ) : (
        <div className="mt-6 flex flex-wrap items-center gap-6">
          <button type="button" className="btn btn-primary" onClick={onOpen}>
            {t.calendlyShow} <Arrow />
          </button>
          <a href={meetingHref} className="link inline-flex items-center gap-1 text-sm">
            {t.calendlyOpen} <ArrowUpRight className="size-3" />
          </a>
        </div>
      )}
      <button type="button" className="link-static mt-8 block text-sm" onClick={onToggleForm}>
        {t.calendlyFallback}
      </button>
    </section>
  );
}
