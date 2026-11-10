"use client";

import { Suspense, use, useCallback, useEffect, useRef, useState, useTransition } from "react";
import { Check, Loader2, MapPin, Send } from "lucide-react";
import { BrandLogo } from "@/components/brand";
import { toast } from "sonner";
import { submitFeedback } from "@/server/feedback-submit";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";
import {
  COPY,
  RATING_QUESTIONS,
  RECOMMEND_OPTIONS,
  RETURN_OPTIONS,
  VISIT_OPTIONS,
  type Locale,
  type RatingKey,
  type VisitType,
  type WouldRecommend,
  type WouldReturn,
} from "@eset/shared/questions";
import { placeLine, type PublicTable } from "@eset/shared/locations";
import { cn } from "@/lib/utils";
import { RatingInput } from "./rating-input";

type FormState = {
  visitType?: VisitType;
  ratings: Partial<Record<RatingKey, number>>;
  wouldReturn?: WouldReturn;
  wouldRecommend?: WouldRecommend;
  improvements: string;
  liked: string;
  visitDate: string;
  guestName: string;
  contact: string;
};

const today = () => {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
};

const emptyState = (visitDate = "", visitType?: VisitType): FormState => ({
  visitType,
  ratings: {},
  improvements: "",
  liked: "",
  visitDate,
  guestName: "",
  contact: "",
});

// Visit type, the ratings, would return, would recommend.
const TOTAL_REQUIRED = 1 + RATING_QUESTIONS.length + 2;
const LOCALE_KEY = "gf-locale";

export function FeedbackForm({ businessName, table: tablePromise }: { businessName: string; table: Promise<PublicTable | null> }) {
  const [locale, setLocale] = useState<Locale>("am");
  const [state, setState] = useState<FormState>(() => emptyState());
  // The table from the QR code (?t=…), once the server has looked it up.
  const [table, setTable] = useState<PublicTable | null>(null);
  // The date is client-only (guest's timezone), so it's filled in after mount.
  const [maxDate, setMaxDate] = useState<string>();
  const [showErrors, setShowErrors] = useState(false);
  const [done, setDone] = useState(false);
  const [pending, startTransition] = useTransition();
  const honeypot = useRef<HTMLInputElement>(null);
  const t = COPY[locale];
  const other: Locale = locale === "am" ? "en" : "am";

  useEffect(() => {
    try {
      const saved = localStorage.getItem(LOCALE_KEY);
      // eslint-disable-next-line react-hooks/set-state-in-effect -- restore saved preference after hydration
      if (saved === "am" || saved === "en") setLocale(saved);
    } catch {}
    const d = today();
    setMaxDate(d);
    setState((s) => (s.visitDate ? s : { ...s, visitDate: d }));
  }, []);

  useEffect(() => {
    document.documentElement.lang = locale;
    try {
      localStorage.setItem(LOCALE_KEY, locale);
    } catch {}
  }, [locale]);

  // A table code means the guest is sitting at that table: preselect dine-in (they can change it).
  const onTable = useCallback((t: PublicTable | null) => {
    setTable(t);
    if (t) setState((s) => (s.visitType ? s : { ...s, visitType: "dine_in" }));
  }, []);

  const answered =
    (state.visitType ? 1 : 0) + Object.keys(state.ratings).length + (state.wouldReturn ? 1 : 0) + (state.wouldRecommend ? 1 : 0);
  const progress = Math.round((answered / TOTAL_REQUIRED) * 100);

  const missingIds = [
    ...(!state.visitType ? ["q-visitType"] : []),
    ...RATING_QUESTIONS.filter((q) => !state.ratings[q.key]).map((q) => `q-${q.key}`),
    ...(!state.wouldReturn ? ["q-wouldReturn"] : []),
    ...(!state.wouldRecommend ? ["q-wouldRecommend"] : []),
  ];

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (missingIds.length) {
      setShowErrors(true);
      toast.error(t.missing);
      document.getElementById(missingIds[0])?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    startTransition(async () => {
      const res = await submitFeedback({
        ...(state.ratings as Record<RatingKey, number>),
        wouldReturn: state.wouldReturn!,
        wouldRecommend: state.wouldRecommend!,
        improvements: state.improvements,
        liked: state.liked,
        visitDate: state.visitDate || today(),
        guestName: state.guestName,
        contact: state.contact,
        locale,
        visitType: state.visitType!,
        // Only the code: the API looks up the table, room and branch itself.
        tableCode: table?.code ?? null,
        website: honeypot.current?.value ?? "",
      });
      if (res.ok) {
        toast.dismiss();
        setDone(true);
        window.scrollTo({ top: 0, behavior: "smooth" });
      } else {
        toast.error(t.error);
      }
    });
  }

  function reset() {
    setState(emptyState(today(), table ? "dine_in" : undefined));
    setShowErrors(false);
    setDone(false);
  }

  const isMissing = (id: string) => showErrors && missingIds.includes(id);

  return (
    <div className="relative min-h-dvh">
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 -z-10 bg-[radial-gradient(ellipse_80%_50%_at_50%_-10%,color-mix(in_oklch,var(--primary)_14%,transparent),transparent)]"
      />

      {/* Top bar */}
      <header className="sticky top-0 z-30 border-b border-border/60 bg-background/80 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-2xl items-center justify-between gap-3 px-4">
          <BrandLogo label={businessName} className="h-12 text-primary" />
          <div className="flex items-center gap-1">
            <div className="flex rounded-lg border bg-muted/60 p-0.5 text-xs font-medium" role="group" aria-label="Language">
              {(["am", "en"] as const).map((l) => (
                <button
                  key={l}
                  type="button"
                  onClick={() => setLocale(l)}
                  aria-pressed={locale === l}
                  className={cn(
                    "rounded-md px-2.5 py-1 transition-colors",
                    locale === l ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {l === "am" ? "አማ" : "EN"}
                </button>
              ))}
            </div>
            <ThemeToggle />
          </div>
        </div>
        {!done && (
          <div className="mx-auto flex max-w-2xl items-center gap-3 px-4 pb-2">
            <Progress value={progress} className="h-1.5" aria-label="Progress" />
            <span className="shrink-0 text-[11px] text-muted-foreground tabular-nums">
              {answered}/{TOTAL_REQUIRED} {t.answered}
            </span>
          </div>
        )}
      </header>

      <main className="mx-auto max-w-2xl px-4 pt-8 pb-16 sm:pt-12">
        {done ? (
          <ThankYou title={t.thanks} body={t.thanksBody} again={t.again} onAgain={reset} />
        ) : (
          <form onSubmit={onSubmit} noValidate className="space-y-6">
            <section className="animate-in space-y-3 duration-500 fade-in slide-in-from-bottom-2">
              {/* Only the chip waits for the request; the rest of the form is static. */}
              <Suspense fallback={null}>
                <TableChip table={tablePromise} locale={locale} label={t.atTable} onTable={onTable} />
              </Suspense>
              <h1 className="font-display text-3xl leading-tight font-semibold tracking-tight text-balance sm:text-4xl">
                {t.title}
              </h1>
              <p className="text-sm leading-relaxed text-pretty text-muted-foreground sm:text-base">{t.intro}</p>
            </section>

            {/* Visit type */}
            <section className="rounded-2xl border bg-card p-4 shadow-sm sm:p-6">
              <h2 className="mb-4 font-display text-xl font-semibold">{t.visitHeading}</h2>
              <ChoiceQuestion
                id="q-visitType"
                label={t.visitType}
                options={VISIT_OPTIONS}
                locale={locale}
                value={state.visitType}
                invalid={isMissing("q-visitType")}
                onChange={(v) => setState((s) => ({ ...s, visitType: v }))}
                className="grid-cols-2 sm:grid-cols-4"
              />
            </section>

            {/* Ratings */}
            <section className="rounded-2xl border bg-card p-4 shadow-sm sm:p-6">
              <div className="mb-5 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                <h2 className="font-display text-xl font-semibold">{t.ratingsHeading}</h2>
                <p className="text-xs text-muted-foreground">{t.ratingsHint}</p>
              </div>
              <ol className="space-y-1">
                {RATING_QUESTIONS.map((q, i) => {
                  const id = `q-${q.key}`;
                  return (
                    <li
                      key={q.key}
                      id={id}
                      className={cn(
                        "-mx-2 scroll-mt-32 rounded-xl px-2 py-3 transition-colors",
                        isMissing(id) && "bg-destructive/5 ring-1 ring-destructive/30",
                      )}
                    >
                      <div className="mb-3 flex items-start gap-3">
                        <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-secondary text-[11px] font-semibold text-secondary-foreground tabular-nums">
                          {i + 1}
                        </span>
                        <div className="min-w-0">
                          <p id={`${id}-label`} className="leading-snug font-medium">
                            {q[locale]}
                          </p>
                          <p className="text-xs text-muted-foreground">{q[other]}</p>
                        </div>
                      </div>
                      <RatingInput
                        name={q.key}
                        locale={locale}
                        labelledBy={`${id}-label`}
                        value={state.ratings[q.key]}
                        onChange={(v) => setState((s) => ({ ...s, ratings: { ...s.ratings, [q.key]: v } }))}
                      />
                    </li>
                  );
                })}
              </ol>
            </section>

            {/* Additional questions */}
            <section className="space-y-6 rounded-2xl border bg-card p-4 shadow-sm sm:p-6">
              <h2 className="font-display text-xl font-semibold">{t.moreHeading}</h2>

              <ChoiceQuestion
                id="q-wouldReturn"
                number={11}
                label={t.wouldReturn}
                options={RETURN_OPTIONS}
                locale={locale}
                value={state.wouldReturn}
                invalid={isMissing("q-wouldReturn")}
                onChange={(v) => setState((s) => ({ ...s, wouldReturn: v }))}
              />
              <ChoiceQuestion
                id="q-wouldRecommend"
                number={12}
                label={t.wouldRecommend}
                options={RECOMMEND_OPTIONS}
                locale={locale}
                value={state.wouldRecommend}
                invalid={isMissing("q-wouldRecommend")}
                onChange={(v) => setState((s) => ({ ...s, wouldRecommend: v }))}
              />

              <div className="space-y-2">
                <Label htmlFor="improvements" className="leading-snug">
                  <span className="text-muted-foreground tabular-nums">13.</span> {t.improvements}
                </Label>
                <Textarea
                  id="improvements"
                  rows={3}
                  maxLength={2000}
                  value={state.improvements}
                  onChange={(e) => setState((s) => ({ ...s, improvements: e.target.value }))}
                  className="resize-none bg-background"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="liked" className="leading-snug">
                  <span className="text-muted-foreground tabular-nums">14.</span> {t.liked}
                </Label>
                <Textarea
                  id="liked"
                  rows={3}
                  maxLength={2000}
                  value={state.liked}
                  onChange={(e) => setState((s) => ({ ...s, liked: e.target.value }))}
                  className="resize-none bg-background"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div className="space-y-2">
                  <Label htmlFor="visitDate">{t.visitDate}</Label>
                  <Input
                    id="visitDate"
                    type="date"
                    max={maxDate}
                    value={state.visitDate}
                    onChange={(e) => setState((s) => ({ ...s, visitDate: e.target.value }))}
                    className="bg-background"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="guestName">{t.name}</Label>
                  <Input
                    id="guestName"
                    autoComplete="name"
                    maxLength={120}
                    value={state.guestName}
                    onChange={(e) => setState((s) => ({ ...s, guestName: e.target.value }))}
                    className="bg-background"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="contact">{t.contact}</Label>
                  <Input
                    id="contact"
                    autoComplete="tel"
                    maxLength={160}
                    value={state.contact}
                    onChange={(e) => setState((s) => ({ ...s, contact: e.target.value }))}
                    className="bg-background"
                  />
                </div>
              </div>

              {/* Honeypot */}
              <input ref={honeypot} name="website" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" />
            </section>

            <Button type="submit" size="lg" disabled={pending} className="h-12 w-full rounded-xl text-base shadow-md">
              {pending ? <Loader2 className="animate-spin" /> : <Send />}
              {pending ? t.submitting : t.submit}
            </Button>
          </form>
        )}
      </main>
    </div>
  );
}

function ChoiceQuestion<V extends string>({
  id,
  number,
  label,
  options,
  locale,
  value,
  invalid,
  onChange,
  className = "grid-cols-3",
}: {
  id: string;
  /** Numbered like the printed questionnaire; extra questions have no number. */
  number?: number;
  label: string;
  options: readonly { value: V; am: string; en: string }[];
  locale: Locale;
  value: V | undefined;
  invalid: boolean;
  onChange: (v: V) => void;
  /** Grid columns for the answers. */
  className?: string;
}) {
  return (
    <div
      id={id}
      className={cn("-mx-2 scroll-mt-32 space-y-3 rounded-xl px-2 py-1", invalid && "bg-destructive/5 ring-1 ring-destructive/30")}
    >
      <p id={`${id}-label`} className="text-sm leading-snug font-medium">
        {number !== undefined && <span className="text-muted-foreground tabular-nums">{number}. </span>}
        {label}
      </p>
      <div role="radiogroup" aria-labelledby={`${id}-label`} className={cn("grid gap-2", className)}>
        {options.map((o) => {
          const on = value === o.value;
          return (
            <button
              key={o.value}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => onChange(o.value)}
              className={cn(
                "flex h-11 items-center justify-center gap-1.5 rounded-xl border bg-background px-2 text-sm font-medium transition-all",
                "hover:border-primary/40 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
                on && "border-primary bg-primary text-primary-foreground shadow-sm hover:border-primary",
              )}
            >
              {on && <Check className="size-4" />}
              {o[locale]}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** "Table 12 · Garden · Bole" when the guest scanned a table's QR code; nothing otherwise. */
function TableChip({
  table: promise,
  locale,
  label,
  onTable,
}: {
  table: Promise<PublicTable | null>;
  locale: Locale;
  label: string;
  onTable: (t: PublicTable | null) => void;
}) {
  const table = use(promise);
  useEffect(() => onTable(table), [table, onTable]);
  if (!table) return null;
  return (
    <p className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-primary/25 bg-primary/8 px-3 py-1 text-sm font-medium text-primary">
      <MapPin aria-hidden className="size-3.5 shrink-0" />
      <span className="sr-only">{label}: </span>
      <span className="truncate">{placeLine(table, locale)}</span>
    </p>
  );
}

function ThankYou({ title, body, again, onAgain }: { title: string; body: string; again: string; onAgain: () => void }) {
  return (
    <div className="flex animate-in flex-col items-center py-12 text-center duration-500 zoom-in-95 fade-in sm:py-20">
      <div className="relative mb-6">
        <span className="absolute inset-0 animate-ping rounded-full bg-emerald-500/20" />
        <span className="relative flex size-20 items-center justify-center rounded-full bg-emerald-600 text-white shadow-lg">
          <Check className="size-10" strokeWidth={2.5} />
        </span>
      </div>
      <h1 className="font-display text-3xl font-semibold text-balance sm:text-4xl">{title}</h1>
      <p className="mt-3 max-w-md text-pretty text-muted-foreground">{body}</p>
      <Button variant="outline" size="lg" className="mt-8 rounded-xl" onClick={onAgain}>
        {again}
      </Button>
    </div>
  );
}
