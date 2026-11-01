import Image from "next/image";
import Link from "next/link";
import type { CoffeeWithOrigin } from "@/lib/data/site";
import type { Dictionary } from "@/lib/i18n";
import { splitNotes, tr, type Locale } from "@/lib/i18n/config";
import { href } from "@/lib/i18n/paths";
import { cn } from "@/lib/utils";
import { Arrow } from "./icons";
import { LotRow } from "./lot-row";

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
      <div className="mt-8 grid gap-6 md:mt-10 md:grid-cols-12 md:items-end">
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

export function StatusDot({ status, label }: { status: string; label: string }) {
  const color =
    status === "spot" ? "bg-forest" : status === "sold_out" ? "bg-ink-mute/40" : status === "afloat" ? "bg-[#c9973b]" : "bg-cherry";
  return (
    <span className="inline-flex items-center gap-2 text-sm whitespace-nowrap">
      <span className={cn("size-1.5 rounded-full", color)} />
      {label}
    </span>
  );
}

/** One lot as a spec row, from a database coffee (home page, region pages). */
export function CoffeeRow({ coffee, locale, t, index }: { coffee: CoffeeWithOrigin; locale: Locale; t: Dictionary; index?: number }) {
  const alt =
    coffee.altitudeMin || coffee.altitudeMax
      ? [coffee.altitudeMin, coffee.altitudeMax].filter(Boolean).map((n) => n!.toLocaleString("en-US")).join("–") + ` ${t.common.masl}`
      : "—";
  return (
    <LotRow
      index={index}
      lot={{
        href: href(locale, `/coffees/${coffee.slug}`),
        image: coffee.images[0] ?? null,
        lotCode: coffee.lotCode,
        name: tr(coffee.name, locale),
        origin: coffee.origin ? tr(coffee.origin.name, locale) : "",
        process: t.process[coffee.process],
        grade: `${coffee.grade} · ${t.tier[coffee.tier]}`,
        altitude: alt,
        notes: splitNotes(coffee.notes, locale),
        status: coffee.status,
        statusLabel: t.status[coffee.status],
      }}
      labels={{
        process: t.common.process,
        grade: t.common.grade,
        altitude: t.common.altitude,
        status: t.common.status,
        addSample: t.coffees.addSample,
        added: t.coffees.added,
      }}
    />
  );
}

export function PageIntro({ label, title, body, children }: { label?: string; title: string; body?: string; children?: React.ReactNode }) {
  return (
    <section className="wrap pt-[calc(var(--header-h)+2.5rem)] pb-10 md:pt-[calc(var(--header-h)+4rem)] md:pb-14">
      <div className="hero-in max-w-5xl">
        {label && <p className="eyebrow">{label}</p>}
        <h1 className="mt-5 font-display text-display-lg text-balance">
          <Rich text={title} />
        </h1>
        {body && <p className="mt-8 max-w-2xl text-lead text-ink-soft">{body}</p>}
        {children}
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
    <section data-hero className="relative isolate flex min-h-[72svh] items-end overflow-hidden bg-forest-950 text-paper">
      <div className="hero-photo absolute inset-0 -z-10">
        <Image src={image} alt="" fill priority sizes="100vw" className="object-cover" />
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgb(7_29_23/0.6)_0%,rgb(7_29_23/0.15)_35%,rgb(7_29_23/0.92)_100%)]" />
      </div>
      <div className="wrap pt-[calc(var(--header-h)+3rem)] pb-12 md:pb-16">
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
