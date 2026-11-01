import Image from "next/image";
import Link from "next/link";
import type { CoffeeWithOrigin } from "@/lib/data/site";
import type { Dictionary } from "@/lib/i18n";
import { splitNotes, tr, type Locale } from "@/lib/i18n/config";
import { href } from "@/lib/i18n/paths";
import { cn } from "@/lib/utils";
import { Arrow } from "./icons";
import { TrayToggle } from "./sample-tray";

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

/** One lot as an editorial row: used on the home page and offer list. */
export function CoffeeRow({ coffee, locale, t, index }: { coffee: CoffeeWithOrigin; locale: Locale; t: Dictionary; index?: number }) {
  const notes = splitNotes(coffee.notes, locale);
  const url = href(locale, `/coffees/${coffee.slug}`);
  return (
    <li className="group relative grid grid-cols-[1fr_auto] items-center gap-x-6 gap-y-3 border-t border-line py-6 md:grid-cols-[4.5rem_minmax(0,2.4fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,2fr)_8rem_auto] md:py-7">
      <div className="photo relative hidden aspect-square w-[4.5rem] md:block">
        {coffee.images[0] && <Image src={coffee.images[0]} alt="" fill sizes="72px" className="object-cover" />}
      </div>
      <div className="min-w-0">
        <p className="num text-[0.7rem] font-semibold tracking-[0.14em] text-ink-mute uppercase">
          {index !== undefined && <span className="me-2">{String(index + 1).padStart(2, "0")}</span>}
          {coffee.lotCode}
        </p>
        <h3 className="mt-1.5 font-display text-[1.6rem] leading-tight">
          <Link href={url} className="after:absolute after:inset-0">
            {tr(coffee.name, locale)}
          </Link>
        </h3>
      </div>
      <div className="col-span-2 flex flex-wrap gap-x-6 gap-y-1 text-sm text-ink-soft md:contents">
        <p>
          <span className="text-ink-mute md:hidden">{t.common.process}: </span>
          {t.process[coffee.process]}
        </p>
        <p>
          <span className="text-ink-mute md:hidden">{t.common.grade}: </span>
          <span className="num">{coffee.grade}</span> · {t.tier[coffee.tier]}
        </p>
        <p className="w-full truncate md:w-auto">{notes.join(" · ")}</p>
        <StatusDot status={coffee.status} label={t.status[coffee.status]} />
      </div>
      <div className="col-start-2 row-start-1 md:col-start-auto md:row-start-auto">
        {coffee.status !== "sold_out" && <TrayToggle code={coffee.lotCode} addLabel={t.coffees.addSample} addedLabel={t.coffees.added} />}
      </div>
    </li>
  );
}

export function PageIntro({ label, title, body, children }: { label?: string; title: string; body?: string; children?: React.ReactNode }) {
  return (
    <section className="wrap pt-[calc(var(--header-h)+4rem)] pb-14 md:pt-[calc(var(--header-h)+7rem)] md:pb-20">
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
