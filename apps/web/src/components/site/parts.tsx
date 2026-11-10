import Link from "next/link";
import type { CoffeeWithOrigin } from "@/lib/data/site";
import type { Dictionary } from "@/lib/i18n";
import { splitNotes, tr, type Locale } from "@eset/shared/i18n/config";
import { href } from "@eset/shared/i18n/paths";
import { cn } from "@/lib/utils";
import { Arrow } from "./icons";
import { Img } from "./img";
import { LotTable, type LotRowData } from "./lot-row";

/** Headline copy may mark emphasis with *asterisks*; it renders as an italic accent. */
export function Rich({ text }: { text: string }) {
  if (!text.includes("*")) return <>{text}</>;
  return (
    <>
      {text.split(/\*(.+?)\*/g).map((part, i) => (i % 2 ? <em key={i}>{part}</em> : part))}
    </>
  );
}

/** Strips the emphasis markers, for metadata and aria labels. */
export const plainText = (s: string) => s.replace(/\*/g, "");

export function SectionHead({
  label,
  title,
  body,
  action,
  index,
  className,
  tone = "light",
}: {
  label: string;
  title: string;
  body?: string;
  action?: React.ReactNode;
  index?: number;
  className?: string;
  tone?: "light" | "dark";
}) {
  const dark = tone === "dark";
  return (
    <div className={cn("reveal", className)}>
      <div className="section-rule" data-tone={tone}>
        <p className={cn("eyebrow", dark && "text-forest-300!")}>{label}</p>
        {index !== undefined && (
          <span className={cn("num ms-auto font-display text-sm italic", dark ? "text-forest-300" : "text-ink-mute")}>
            {String(index).padStart(2, "0")}
          </span>
        )}
      </div>
      <div className="mt-6 grid gap-5 md:mt-8 md:grid-cols-12 md:items-end">
        <h2 className="font-display text-display-md text-balance md:col-span-7">
          <Rich text={title} />
        </h2>
        {(body || action) && (
          <div className="md:col-span-4 md:col-start-9">
            {body && <p className={cn("leading-relaxed", dark ? "text-forest-100/80" : "text-ink-soft")}>{body}</p>}
            {action && <div className="mt-6">{action}</div>}
          </div>
        )}
      </div>
    </div>
  );
}

export function TextLink({ to, children, className }: { to: string; children: React.ReactNode; className?: string }) {
  return (
    <Link href={to} className={cn("group inline-flex items-center gap-2 text-[0.95rem] font-semibold", className)}>
      <span className="link-static">{children}</span>
      <Arrow />
    </Link>
  );
}

export function Altitude({ min, max, unit }: { min: number | null; max: number | null; unit: string }) {
  if (!min && !max) return <>—</>;
  const f = (n: number) => n.toLocaleString("en-US");
  return (
    <span className="num" dir="ltr">
      {min && max ? `${f(min)}–${f(max)}` : f((min ?? max)!)} {unit}
    </span>
  );
}

export { StatusDot } from "./lot-row";

/** A database coffee as a lot-table row. */
export function lotFromCoffee(coffee: CoffeeWithOrigin, locale: Locale, t: Dictionary): LotRowData {
  const alt =
    coffee.altitudeMin || coffee.altitudeMax
      ? [coffee.altitudeMin, coffee.altitudeMax].filter(Boolean).map((n) => n!.toLocaleString("en-US")).join("–") + ` ${t.common.masl}`
      : "—";
  return {
    href: href(locale, `/coffees/${coffee.slug}`),
    image: coffee.images[0] ?? null,
    lotCode: coffee.lotCode,
    name: tr(coffee.name, locale),
    origin: coffee.origin ? tr(coffee.origin.name, locale) : "—",
    process: t.process[coffee.process],
    grade: coffee.grade,
    tier: t.tier[coffee.tier],
    altitude: alt,
    cropYear: coffee.cropYear ?? "",
    notes: splitNotes(coffee.notes, locale),
    status: coffee.status,
    statusLabel: t.status[coffee.status],
  };
}

export const lotTableLabels = (t: Dictionary) => ({
  lot: t.common.lot,
  coffee: t.coffees.colCoffee,
  origin: t.common.region,
  process: t.common.process,
  grade: t.common.grade,
  altitude: t.common.altitude,
  status: t.common.status,
  sample: t.coffees.colSample,
  addSample: t.coffees.addSample,
  added: t.coffees.added,
});

/** Database coffees as the lot table (home page, region and lot pages). */
export function CoffeeTable({
  coffees,
  locale,
  t,
  tone,
  showOrigin,
}: {
  coffees: CoffeeWithOrigin[];
  locale: Locale;
  t: Dictionary;
  tone?: "paper" | "mist";
  showOrigin?: boolean;
}) {
  return <LotTable lots={coffees.map((c) => lotFromCoffee(c, locale, t))} labels={lotTableLabels(t)} tone={tone} showOrigin={showOrigin} />;
}

/**
 * Inner-page heading without a photo. `wide` puts the children (a summary of
 * figures) in a column beside the title instead of under it.
 */
export function PageIntro({
  label,
  title,
  body,
  children,
  wide,
}: {
  label?: string;
  title: string;
  body?: string;
  children?: React.ReactNode;
  wide?: boolean;
}) {
  return (
    <section className="wrap pt-[calc(var(--header-h)+2rem)] pb-8 md:pt-[calc(var(--header-h)+3.5rem)] md:pb-12">
      <div className={cn("hero-in", wide ? "grid gap-8 md:grid-cols-12 md:items-end md:gap-8" : "max-w-5xl")}>
        <div className={cn(wide && "md:col-span-7")}>
          {label && <p className="eyebrow">{label}</p>}
          <h1 className="mt-4 font-display text-display-lg text-balance">
            <Rich text={title} />
          </h1>
          {body && <p className="mt-6 max-w-2xl text-lead text-ink-soft">{body}</p>}
        </div>
        {children && <div className={cn(wide && "md:col-span-5 md:col-start-8")}>{children}</div>}
      </div>
    </section>
  );
}

/** A 1–5 rating as five short bars, with the number for screen readers. */
export function Meter({ value, label }: { value: number | null; label: string }) {
  if (!value) return <span className="text-ink-mute">—</span>;
  return (
    <span className="meter" role="img" aria-label={`${label}: ${value} / 5`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <span key={n} data-on={n <= value || undefined} />
      ))}
    </span>
  );
}

/** "Oct – Jan" from [10, 11, 12, 1]. */
export function harvestWindow(months: number[], names: string[]) {
  if (!months.length) return "—";
  const first = names[months[0] - 1];
  const last = names[months[months.length - 1] - 1];
  return first === last ? first : `${first} – ${last}`;
}

/** Inner-page hero over a photo: the same language as the home and region heroes. */
export function PhotoHero({
  label,
  title,
  body,
  image,
  children,
}: {
  label: string;
  title: string;
  body?: string;
  image: string;
  children?: React.ReactNode;
}) {
  return (
    <section data-hero className="relative isolate flex min-h-[62svh] md:min-h-[66svh] items-end overflow-hidden bg-forest-950 text-paper">
      <div className="hero-photo absolute inset-0 -z-10">
        <Img src={image} fill priority sizes="100vw" className="object-cover" />
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgb(7_29_23/0.6)_0%,rgb(7_29_23/0.15)_35%,rgb(7_29_23/0.92)_100%)]" />
      </div>
      <div className="wrap pt-[calc(var(--header-h)+3rem)] pb-10 md:pb-14">
        <div className="hero-in max-w-4xl">
          <p className="eyebrow text-paper/75!">{label}</p>
          <h1 className="mt-6 font-display text-display-lg text-balance">
            <Rich text={title} />
          </h1>
          {body && <p className="mt-8 max-w-xl text-lead text-paper/85">{body}</p>}
          {children}
        </div>
      </div>
    </section>
  );
}
