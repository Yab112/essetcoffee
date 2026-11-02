"use client";

import { useActionState, useEffect, useState } from "react";
import { submitInquiry, type InquiryState } from "@/server/inquiry-submit";
import type { Locale } from "@/lib/i18n/config";
import { Arrow, Check, Close } from "./icons";
import { useTray } from "./sample-tray";

type Kind = "sample" | "quote" | "contact" | "meeting";

export type InquiryLabels = {
  kindLabel: string;
  kinds: Record<Kind, string>;
  name: string;
  company: string;
  email: string;
  phone: string;
  country: string;
  destination: string;
  volume: string;
  volumePlaceholder: string;
  lots: string;
  lotsNone: string;
  message: string;
  messagePlaceholder: string;
  submit: string;
  sending: string;
  success: string;
  error: string;
  invalid: string;
  privacy: string;
  browse: string;
  /** Newsletter opt-in checkbox label; no checkbox when absent. */
  newsletter?: string;
};

export function InquiryForm({ locale, labels, offerHref }: { locale: Locale; labels: InquiryLabels; offerHref: string }) {
  const [state, action, pending] = useActionState<InquiryState, FormData>(submitInquiry, undefined);
  const tray = useTray();
  const [kind, setKind] = useState<Kind>("sample");
  const [extraLots, setExtraLots] = useState<string[]>([]);

  // Read ?type= and ?lot= once on mount; the page HTML itself is static.
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const t = q.get("type");
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time sync from URL
    if (t === "sample" || t === "quote" || t === "contact" || t === "meeting") setKind(t);
    else setKind("contact");
    // One lot code, or several separated by commas (e.g. "samples from this region").
    const lots = (q.get("lot") ?? "").split(",").filter((l) => /^[A-Za-z0-9-]{2,40}$/.test(l)).slice(0, 12);
    if (lots.length) setExtraLots(lots);
  }, []);

  useEffect(() => {
    if (state?.ok && kind === "sample") tray.clear();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state?.ok]);

  const lots = [...new Set([...extraLots, ...tray.lots])];
  const showLots = kind === "sample" || kind === "quote";
  const f = state?.fields ?? {};

  if (state?.ok) {
    return (
      <div className="reveal border-t border-forest pt-10">
        <p className="flex max-w-md items-start gap-3 font-display text-display-sm">
          <Check className="mt-2 size-6 shrink-0 text-forest" />
          {labels.success}
        </p>
      </div>
    );
  }

  return (
    <form action={action} className="space-y-10" noValidate={false}>
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="kind" value={kind} />
      <input type="hidden" name="lots" value={showLots ? lots.join(",") : ""} />
      <div aria-hidden className="absolute -start-[9999px] h-0 overflow-hidden">
        <label>
          Website <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <fieldset>
        <legend className="eyebrow mb-4">{labels.kindLabel}</legend>
        <div className="flex flex-wrap gap-2">
          {(Object.keys(labels.kinds) as Kind[]).map((k) => (
            <button key={k} type="button" className="chip h-10 px-4 text-sm" aria-pressed={kind === k} onClick={() => setKind(k)}>
              {labels.kinds[k]}
            </button>
          ))}
        </div>
      </fieldset>

      <div className="grid gap-x-8 gap-y-8 sm:grid-cols-2">
        <Field name="name" label={labels.name} required autoComplete="name" defaultValue={f.name} />
        <Field name="company" label={labels.company} autoComplete="organization" defaultValue={f.company} />
        <Field name="email" type="email" label={labels.email} required autoComplete="email" defaultValue={f.email} />
        <Field name="phone" type="tel" label={labels.phone} autoComplete="tel" defaultValue={f.phone} />
        <Field name="country" label={labels.country} autoComplete="country-name" defaultValue={f.country} />
        {/* Always present (optional), so the form never jumps when the request type is read from the URL. */}
        <Field name="destination" label={labels.destination} defaultValue={f.destination} />
        <Field name="volume" label={labels.volume} placeholder={labels.volumePlaceholder} defaultValue={f.volume} className="sm:col-span-2" />
        <label className="block sm:col-span-2">
          <span className="text-sm font-medium">{labels.message}</span>
          <textarea name="message" rows={4} placeholder={labels.messagePlaceholder} defaultValue={f.message} className="field resize-y" />
        </label>
      </div>

      {/* Last before the button: the only part that depends on the request type. */}
      {showLots && (
        <div>
          <p className="eyebrow mb-3">{labels.lots}</p>
          {lots.length === 0 ? (
            <p className="text-sm text-ink-mute">
              {labels.lotsNone}{" "}
              <a href={offerHref} className="link-static text-ink">
                {labels.browse}
              </a>
            </p>
          ) : (
            <ul className="flex flex-wrap gap-2">
              {lots.map((l) => (
                <li key={l} className="num inline-flex h-9 items-center gap-2 rounded-full bg-forest-100 ps-3.5 pe-1.5 text-sm text-forest-900">
                  {l}
                  <button
                    type="button"
                    aria-label={`Remove ${l}`}
                    className="flex size-6 items-center justify-center rounded-full hover:bg-forest/10"
                    onClick={() => {
                      setExtraLots((x) => x.filter((y) => y !== l));
                      if (tray.lots.includes(l)) tray.toggle(l);
                    }}
                  >
                    <Close className="size-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {labels.newsletter && (
        <label className="flex items-start gap-3 text-sm text-ink-soft">
          <input type="checkbox" name="newsletter" className="mt-1 size-4 shrink-0 accent-forest" />
          <span>{labels.newsletter}</span>
        </label>
      )}

      {state?.error && (
        <p role="alert" className="text-sm text-cherry">
          {state.error === "invalid" ? labels.invalid : labels.error}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-6">
        <button type="submit" disabled={pending} className="btn btn-primary disabled:opacity-60">
          {pending ? labels.sending : labels.submit} {!pending && <Arrow />}
        </button>
        <p className="text-xs text-ink-mute">{labels.privacy}</p>
      </div>
    </form>
  );
}

function Field({
  label,
  className = "",
  ...props
}: React.InputHTMLAttributes<HTMLInputElement> & { label: string; name: string }) {
  return (
    <label className={`block ${className}`}>
      <span className="text-sm font-medium">
        {label}
        {props.required && <span className="text-cherry"> *</span>}
      </span>
      <input {...props} className="field" />
    </label>
  );
}
