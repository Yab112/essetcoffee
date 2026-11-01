import Image from "next/image";
import Link from "next/link";
import { Arrow, ArrowUpRight } from "@/components/site/icons";
import { CoffeeRow, SectionHead, TextLink } from "@/components/site/parts";
import { TrayBar } from "@/components/site/sample-tray";
import { getCoffees, getOrigins, getPosts, getSettings } from "@/lib/data/site";
import { getDictionary, resolveLocale, tr } from "@/lib/i18n";
import { href } from "@/lib/i18n/paths";
import { PHOTOS } from "@/lib/photos";

const JOURNEY_PHOTOS = [
  PHOTOS.handCherries,
  PHOTOS.dryingBedsBlue,
  PHOTOS.dryingBedsClose,
  PHOTOS.sorting,
  PHOTOS.elders,
  PHOTOS.farmerBag,
];

export default async function HomePage({ params }: PageProps<"/[lang]">) {
  const locale = await resolveLocale(params);
  const [t, coffees, origins, posts, settings] = await Promise.all([
    getDictionary(locale),
    getCoffees(),
    getOrigins(),
    getPosts(),
    getSettings(),
  ]);
  const h = t.home;
  const featured = (coffees.filter((c) => c.featured).length ? coffees.filter((c) => c.featured) : coffees).slice(0, 5);
  const facts = settings.facts;

  return (
    <>
      {/* ---------- Hero ---------- */}
      <section data-hero className="relative isolate flex min-h-[100svh] items-end overflow-hidden bg-forest-950 text-paper">
        <div className="hero-photo absolute inset-0 -z-10">
          <Image src={PHOTOS.aerialSunrise} alt="" fill priority sizes="100vw" className="object-cover object-[50%_40%]" />
          <div className="absolute inset-0 bg-[linear-gradient(180deg,rgb(7_29_23/0.55)_0%,rgb(7_29_23/0.05)_30%,rgb(7_29_23/0.25)_55%,rgb(7_29_23/0.88)_100%)]" />
        </div>
        <div className="wrap pt-[calc(var(--header-h)+3rem)] pb-10 md:pb-14">
          <div className="hero-in max-w-[64rem]">
            <p className="eyebrow text-paper/75!">{h.heroEyebrow}</p>
            <h1 className="mt-6 font-display text-display-xl text-balance">{h.heroTitle}</h1>
            <p className="mt-8 max-w-xl text-lead text-paper/85">{h.heroBody}</p>
            <div className="mt-10 flex flex-wrap gap-3">
              <Link href={href(locale, "/coffees")} className="btn btn-light">
                {h.heroPrimary} <Arrow />
              </Link>
              <Link href={href(locale, "/contact?type=sample")} className="btn btn-outline text-paper">
                {h.heroSecondary}
              </Link>
            </div>
          </div>
          <div className="mt-12 flex items-end justify-between gap-6 border-t border-white/20 pt-5 md:mt-16 text-xs text-paper/70">
            <p>{h.heroCaption}</p>
            <span aria-hidden className="hidden h-8 w-px animate-pulse bg-paper/60 sm:block" />
          </div>
        </div>
      </section>

      {/* ---------- Facts ---------- */}
      <section className="wrap">
        <dl className="grid grid-cols-2 border-b border-line md:grid-cols-4">
          {[
            { v: String(facts.tradingSince), l: h.factsTrading, prefix: t.common.since },
            { v: String(facts.coffeeSince), l: h.factsCoffee, prefix: t.common.since },
            { v: String(facts.farmHectares), l: h.factsFarm },
            { v: h.factsOfficesValue, l: h.factsOffices, small: true },
          ].map((f, i) => (
            <div
              key={f.l}
              className={`reveal py-10 md:py-14 ${i % 2 === 1 ? "ps-6 md:ps-8" : ""} ${i > 0 ? "md:border-s md:border-line md:ps-8" : ""} ${i < 2 ? "border-b border-line md:border-b-0" : ""}`}
            >
              <dt className="eyebrow">{f.prefix ? `${f.prefix} · ${f.l}` : f.l}</dt>
              <dd className={`num mt-4 font-display ${f.small ? "text-[1.7rem] leading-tight md:text-[2rem]" : "text-[3.2rem] leading-none md:text-[4.25rem]"}`}>
                {f.v}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      {/* ---------- Intro ---------- */}
      <section className="wrap py-24 md:py-36">
        <div className="grid gap-12 md:grid-cols-12 md:gap-8">
          <div className="reveal-img photo aspect-[4/5] md:col-span-5">
            <Image src={PHOTOS.founderBeds} alt="" fill sizes="(min-width: 768px) 40vw, 100vw" className="object-cover" />
          </div>
          <div className="flex flex-col justify-center md:col-span-6 md:col-start-7">
            <div className="reveal">
              <p className="eyebrow">{h.introLabel}</p>
              <h2 className="mt-5 font-display text-display-md text-balance">{h.introTitle}</h2>
              <div className="mt-8 max-w-xl space-y-5 leading-relaxed text-ink-soft">
                <p>{h.introBody1}</p>
                <p>{h.introBody2}</p>
              </div>
              <TextLink to={href(locale, "/about")} className="mt-10">
                {h.introLink}
              </TextLink>
            </div>
          </div>
        </div>
      </section>

      {/* ---------- Current offer ---------- */}
      <section className="bg-mist py-24 md:py-32">
        <div className="wrap">
          <SectionHead
            label={h.offerLabel}
            title={h.offerTitle}
            body={h.offerBody}
            action={<TextLink to={href(locale, "/coffees")}>{h.offerAll}</TextLink>}
          />
          <ul className="mt-14 border-b border-line md:mt-20">
            {featured.map((c, i) => (
              <CoffeeRow key={c.id} coffee={c} locale={locale} t={t} index={i} />
            ))}
          </ul>
        </div>
      </section>

      {/* ---------- Origins ---------- */}
      <section className="wrap py-24 md:py-36">
        <SectionHead label={h.originsLabel} title={h.originsTitle} body={h.originsBody} />
        <div className="mt-14 grid gap-10 md:mt-20 md:grid-cols-12 md:gap-8">
          <ol className="origin-list md:col-span-6">
            {origins.map((o, i) => (
              <li key={o.id} className="border-t border-line last:border-b">
                <Link href={href(locale, `/origins/${o.slug}`)} className="flex items-baseline gap-5 py-5 md:py-6">
                  <span className="num w-6 text-xs text-ink-mute">{String(i + 1).padStart(2, "0")}</span>
                  <span className="font-display text-[2rem] leading-none md:text-[2.6rem]">{tr(o.name, locale)}</span>
                  <span className="num ms-auto hidden text-sm text-ink-mute sm:block" dir="ltr">
                    {o.altitudeMin?.toLocaleString("en-US")}–{o.altitudeMax?.toLocaleString("en-US")} m
                  </span>
                </Link>
              </li>
            ))}
          </ol>
          <div className="origin-stage photo relative hidden aspect-[4/5] md:col-span-5 md:col-start-8 md:block">
            <Image src={PHOTOS.aerialValley} alt="" fill sizes="40vw" className="object-cover" data-default />
            {origins.map(
              (o) =>
                o.image && (
                  <Image key={o.id} src={o.image} alt="" fill sizes="40vw" className="object-cover" loading="lazy" />
                ),
            )}
          </div>
        </div>
      </section>

      {/* ---------- Journey ---------- */}
      <section className="overflow-hidden bg-forest text-paper">
        <div className="wrap py-24 md:py-32">
          <SectionHead label={h.journeyLabel} title={h.journeyTitle} tone="dark" />
          <ol className="snap-row -mx-[var(--gutter)] mt-14 flex gap-5 overflow-x-auto px-[var(--gutter)] pb-2 md:mt-20 md:grid md:grid-cols-3 md:gap-x-8 md:gap-y-16 md:overflow-visible">
            {h.journey.map((step, i) => (
              <li key={step.title} className="reveal w-[78vw] shrink-0 sm:w-[46vw] md:w-auto">
                <div className="photo aspect-[4/3] bg-forest-900">
                  <Image src={JOURNEY_PHOTOS[i]} alt="" fill sizes="(min-width: 768px) 30vw, 78vw" className="object-cover" />
                </div>
                <p className="num mt-6 text-xs text-forest-300">{String(i + 1).padStart(2, "0")}</p>
                <h3 className="mt-2 font-display text-[1.75rem]">{step.title}</h3>
                <p className="mt-3 max-w-sm text-[0.95rem] leading-relaxed text-forest-100/80">{step.body}</p>
              </li>
            ))}
          </ol>
          <TextLink to={href(locale, "/quality")} className="mt-14 text-paper">
            {t.nav.quality}
          </TextLink>
        </div>
      </section>

      {/* ---------- Calendar ---------- */}
      <section className="wrap py-24 md:py-32">
        <SectionHead label={h.calendarLabel} title={h.calendarTitle} body={h.calendarBody} />
        <HarvestCalendar
          months={t.months}
          rows={[
            { label: h.calendarRows.harvest, months: [10, 11, 12, 1], tone: "bg-cherry" },
            { label: h.calendarRows.drying, months: [11, 12, 1, 2], tone: "bg-[#c9973b]" },
            { label: h.calendarRows.shipping, months: [2, 3, 4, 5, 6, 7, 8], tone: "bg-forest" },
          ]}
        />
      </section>

      {/* ---------- Markets ---------- */}
      <section className="border-t border-line">
        <div className="wrap py-24 md:py-32">
          <SectionHead label={h.marketsLabel} title={h.marketsTitle} />
          <ul className="mt-14 grid gap-px bg-line sm:grid-cols-2 lg:grid-cols-4 md:mt-20">
            {h.markets.map((m, i) => (
              <li key={m.name} className="reveal bg-paper py-8 sm:pe-8 sm:[&:nth-child(even)]:ps-8 lg:ps-8 lg:first:ps-0">
                <p className="num text-xs text-ink-mute">{String(i + 1).padStart(2, "0")}</p>
                <h3 className="mt-4 font-display text-[2rem] leading-tight">{m.name}</h3>
                <p className="mt-3 text-[0.95rem] leading-relaxed text-ink-soft">{m.body}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ---------- Roasted ---------- */}
      <section className="bg-cream">
        <div className="wrap grid items-center gap-12 py-24 md:grid-cols-12 md:gap-8 md:py-32">
          <div className="reveal md:col-span-5">
            <p className="eyebrow">{h.roastedLabel}</p>
            <h2 className="mt-5 font-display text-display-md text-balance">{h.roastedTitle}</h2>
            <p className="mt-8 max-w-md leading-relaxed text-ink-soft">{h.roastedBody}</p>
          </div>
          <div className="grid grid-cols-2 gap-4 md:col-span-6 md:col-start-7">
            <div className="reveal-img photo aspect-[3/4]">
              <Image src={PHOTOS.packCups} alt="" fill sizes="(min-width: 768px) 25vw, 50vw" className="object-cover" />
            </div>
            <div className="reveal-img photo mt-16 aspect-[3/4]">
              <Image src={PHOTOS.farmerBag} alt="" fill sizes="(min-width: 768px) 25vw, 50vw" className="object-cover" />
            </div>
          </div>
        </div>
      </section>

      {/* ---------- Journal ---------- */}
      {posts.length > 0 && (
        <section className="wrap py-24 md:py-32">
          <SectionHead
            label={h.journalLabel}
            title={h.journalTitle}
            action={<TextLink to={href(locale, "/journal")}>{t.common.viewAll}</TextLink>}
          />
          <ul className="mt-14 grid gap-12 md:mt-20 md:grid-cols-2 md:gap-8">
            {posts.slice(0, 2).map((p) => (
              <li key={p.id} className="reveal group relative">
                <div className="photo photo-zoom aspect-[4/3]">
                  {p.cover && <Image src={p.cover} alt="" fill sizes="(min-width: 768px) 45vw, 100vw" className="object-cover" />}
                </div>
                <p className="eyebrow mt-6">
                  {t.journal.kinds[p.kind]}
                  {p.location ? ` · ${p.location}` : ""}
                  {p.eventDate ? ` · ${p.eventDate.slice(0, 4)}` : ""}
                </p>
                <h3 className="mt-3 font-display text-[2rem] leading-tight">
                  <Link href={href(locale, `/journal/${p.slug}`)} className="after:absolute after:inset-0">
                    {tr(p.title, locale)}
                  </Link>
                </h3>
                <p className="mt-3 max-w-lg leading-relaxed text-ink-soft">{tr(p.excerpt, locale)}</p>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* ---------- CTA ---------- */}
      <section className="relative isolate overflow-hidden bg-forest-950 text-paper">
        <Image src={PHOTOS.dryingBedsAerial} alt="" fill sizes="100vw" className="-z-10 object-cover opacity-35" />
        <div className="wrap py-28 md:py-40">
          <div className="reveal max-w-3xl">
            <h2 className="font-display text-display-lg text-balance">{h.ctaTitle}</h2>
            <p className="mt-8 max-w-xl text-lead text-paper/80">{h.ctaBody}</p>
            <div className="mt-10 flex flex-wrap gap-3">
              <Link href={href(locale, "/contact?type=sample")} className="btn btn-light">
                {h.ctaPrimary} <Arrow />
              </Link>
              <Link href={href(locale, "/contact")} className="btn btn-outline text-paper">
                {h.ctaSecondary} <ArrowUpRight />
              </Link>
            </div>
          </div>
        </div>
      </section>

      <TrayBar label={t.coffees.tray} cta={t.coffees.trayCta} clearLabel={t.coffees.trayClear} contactHref={href(locale, "/contact")} />
    </>
  );
}

function HarvestCalendar({
  months,
  rows,
}: {
  months: string[];
  rows: { label: string; months: number[]; tone: string }[];
}) {
  return (
    <div className="reveal mt-14 overflow-x-auto md:mt-20">
      <table className="w-full min-w-[44rem] table-fixed border-collapse text-sm">
        <thead>
          <tr>
            <th className="w-44 md:w-52" />
            {months.map((m) => (
              <th key={m} scope="col" className="pb-4 text-center text-xs font-medium text-ink-mute">
                {m}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.label} className="border-t border-line">
              <th scope="row" className="py-5 pe-6 text-start font-medium">
                {r.label}
              </th>
              {months.map((m, i) => {
                const on = r.months.includes(i + 1);
                const prev = r.months.includes(i === 0 ? 12 : i);
                const next = r.months.includes(i === 11 ? 1 : i + 2);
                return (
                  <td key={m} className="px-0 py-5">
                    <div
                      className={`h-2.5 ${on ? r.tone : "bg-mist"} ${on && !prev ? "ms-1 rounded-s-full" : ""} ${on && !next ? "me-1 rounded-e-full" : ""} ${!on ? "mx-1 rounded-full" : ""}`}
                    />
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
