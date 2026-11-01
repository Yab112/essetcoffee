import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Arrow } from "@/components/site/icons";
import { EthiopiaMap } from "@/components/site/ethiopia-map";
import { Altitude, CoffeeRow, harvestWindow, Meter, TextLink } from "@/components/site/parts";
import { TrayBar } from "@/components/site/sample-tray";
import { getCoffees, getOrigin, getOrigins } from "@/lib/data/site";
import { fmt, getDictionary, LOCALE_META, LOCALES, resolveLocale, splitNotes, tr } from "@/lib/i18n";
import { href } from "@/lib/i18n/paths";
import { PHOTOS } from "@/lib/photos";

export async function generateStaticParams() {
  const origins = await getOrigins();
  return LOCALES.flatMap((lang) => origins.map((o) => ({ lang, slug: o.slug })));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/origins/[slug]">): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const { slug } = await params;
  const origin = await getOrigin(slug);
  if (!origin) return {};
  return {
    title: tr(origin.name, locale),
    description: tr(origin.summary, locale),
    alternates: {
      canonical: href(locale, `/origins/${slug}`),
      languages: Object.fromEntries(LOCALES.map((l) => [LOCALE_META[l].htmlLang, href(l, `/origins/${slug}`)])),
    },
    openGraph: origin.image ? { images: [origin.image] } : undefined,
  };
}

const FIELD_PHOTOS = [
  PHOTOS.handCherries,
  PHOTOS.sorting,
  PHOTOS.dryingBedsClose,
  PHOTOS.elders,
  PHOTOS.founderPicking,
  PHOTOS.farmerBag,
  PHOTOS.cherriesSunlit,
  PHOTOS.dryingBedsBlue,
  PHOTOS.community,
  PHOTOS.cherriesBranch,
];

export default async function OriginPage({ params }: PageProps<"/[lang]/origins/[slug]">) {
  const locale = await resolveLocale(params);
  const { slug } = await params;
  const [t, origin, coffees, origins] = await Promise.all([getDictionary(locale), getOrigin(slug), getCoffees(), getOrigins()]);
  if (!origin) notFound();

  const name = tr(origin.name, locale);
  const o = t.origins;
  const lots = coffees.filter((c) => c.originId === origin.id);
  const profile = splitNotes(origin.profile, locale);
  const story = tr(origin.story, locale)
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
  const zone = tr(origin.zone, locale);
  const ourWork = tr(origin.ourWork, locale);
  const bestFor = tr(origin.bestFor, locale);
  const processes = origin.processes.map((p) => t.process[p as keyof typeof t.process] ?? p).join(", ");
  const index = origins.findIndex((x) => x.id === origin.id);
  // Field photos for the story column: rotate through the pool so each region
  // gets a different pair, never repeating its own hero photo.
  const pool = FIELD_PHOTOS.filter((p) => p !== origin.image);
  const extra = [pool[(index * 2) % pool.length], pool[(index * 2 + 1) % pool.length]];
  const others = origins.filter((x) => x.id !== origin.id);
  const samplesHref = `${href(locale, "/contact")}?type=sample${lots.length ? `&lot=${encodeURIComponent(lots.map((l) => l.lotCode).join(","))}` : ""}`;

  const specs: [string, React.ReactNode][] = [
    [o.zone, zone || "—"],
    [o.keyAreas, origin.keyAreas || "—"],
    [t.common.altitude, <Altitude key="a" min={origin.altitudeMin} max={origin.altitudeMax} unit={t.common.masl} />],
    [o.harvestWindow, harvestWindow(origin.harvestMonths, t.months)],
    [o.varieties, origin.varieties || "—"],
    [o.processes, processes || "—"],
    [o.grades, origin.grades || "—"],
    [o.soil, tr(origin.soil, locale) || "—"],
    [o.rainfall, origin.rainfall ? <span key="r" className="num" dir="ltr">{origin.rainfall}</span> : "—"],
  ];

  return (
    <>
      {/* ---------- Hero ---------- */}
      <section data-hero className="relative isolate flex min-h-[78svh] items-end overflow-hidden bg-forest-950 text-paper">
        {origin.image && (
          <div className="hero-photo absolute inset-0 -z-10">
            <Image src={origin.image} alt="" fill priority sizes="100vw" className="object-cover" />
            <div className="absolute inset-0 bg-[linear-gradient(180deg,rgb(7_29_23/0.55)_0%,rgb(7_29_23/0.1)_35%,rgb(7_29_23/0.85)_100%)]" />
          </div>
        )}
        <div className="wrap pt-[calc(var(--header-h)+3rem)] pb-12 md:pb-16">
          <div className="hero-in max-w-4xl">
            <p className="eyebrow text-paper/75!">
              <Link href={href(locale, "/origins")} className="link">
                {t.nav.origins}
              </Link>
              {zone && <span> · {zone}</span>}
            </p>
            <h1 className="mt-6 font-display text-display-xl text-balance">{name}</h1>
            <p className="mt-8 max-w-xl text-lead text-paper/85">{tr(origin.summary, locale)}</p>
            <div className="mt-10 flex flex-wrap gap-3">
              <Link href={samplesHref} className="btn btn-light">
                {fmt(o.samplesFrom, { origin: name })} <Arrow />
              </Link>
              {lots.length > 0 && (
                <a href="#lots" className="btn btn-outline text-paper">
                  {fmt(o.lotsOnOffer, { n: lots.length })}
                </a>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* ---------- Key facts ---------- */}
      <section className="wrap">
        <dl className="grid grid-cols-2 border-b border-line md:grid-cols-4">
          {[
            [t.common.altitude, <Altitude key="a" min={origin.altitudeMin} max={origin.altitudeMax} unit={t.common.masl} />],
            [o.harvestWindow, harvestWindow(origin.harvestMonths, t.months)],
            [o.processes, processes || "—"],
            [o.grades, <span key="g" className="num">{origin.grades || "—"}</span>],
          ].map(([label, value], i) => (
            <div
              key={i}
              className={`reveal py-8 md:py-12 ${i % 2 ? "ps-6" : ""} ${i > 0 ? "md:border-s md:border-line md:ps-8" : ""} ${i < 2 ? "border-b border-line md:border-b-0" : ""}`}
            >
              <dt className="eyebrow">{label}</dt>
              <dd className="mt-4 font-display text-[1.45rem] leading-tight sm:text-[1.9rem] md:text-[2.5rem]">{value}</dd>
            </div>
          ))}
        </dl>
      </section>

      {/* ---------- Where it grows + story ---------- */}
      <section className="wrap py-24 md:py-32">
        <div className="grid gap-14 md:grid-cols-12 md:gap-8">
          <div className="reveal md:col-span-5 md:sticky md:top-[calc(var(--header-h)+2rem)] md:self-start">
            <div className="section-rule">
              <p className="eyebrow">{o.whereTitle}</p>
            </div>
            <EthiopiaMap
              regions={origins.map((x) => ({ name: tr(x.name, locale), lat: x.lat, lng: x.lng }))}
              active={index}
              className="mt-8 w-full"
            />
            {origin.keyAreas && (
              <p className="mt-6 text-sm text-ink-soft">
                <span className="text-ink-mute">{o.keyAreas}: </span>
                {origin.keyAreas}
              </p>
            )}
          </div>
          <div className="md:col-span-6 md:col-start-7">
            {story.length > 0 && (
              <div className="prose-eset reveal max-w-2xl">
                {story.map((p, i) => (
                  <p key={i}>{p}</p>
                ))}
              </div>
            )}
            {ourWork && (
              <div className="reveal mt-10 border-s-2 border-sun ps-6">
                <p className="eyebrow">{o.ourWork}</p>
                <p className="mt-3 font-display text-2xl leading-snug text-balance">{ourWork}</p>
              </div>
            )}
            {/* Two photos from the field, staggered, with the facts that matter beneath. */}
            <div className="mt-14 grid grid-cols-2 gap-4">
              <figure className="reveal-img">
                <div className="photo aspect-[3/4]">
                  <Image src={extra[0]} alt="" fill sizes="(min-width: 768px) 24vw, 50vw" className="object-cover" />
                </div>
                <figcaption className="mt-3 text-sm text-ink-mute">{zone || name}</figcaption>
              </figure>
              <figure className="reveal-img mt-16">
                <div className="photo aspect-[3/4]">
                  <Image src={extra[1]} alt="" fill sizes="(min-width: 768px) 24vw, 50vw" className="object-cover" />
                </div>
                <figcaption className="mt-3 text-sm text-ink-mute">
                  {[processes, origin.grades].filter(Boolean).join(" · ")}
                </figcaption>
              </figure>
            </div>
          </div>
        </div>
      </section>

      {/* ---------- Cup character ---------- */}
      <section className="bg-forest text-paper" data-tone="dark">
        <div className="wrap grid gap-14 py-24 md:grid-cols-12 md:gap-8 md:py-32">
          <div className="reveal md:col-span-6">
            <div className="section-rule" data-tone="dark">
              <p className="eyebrow text-forest-300!">{o.cup}</p>
            </div>
            <p className="mt-10 font-display text-display-md text-balance">{profile.length ? profile.join(" · ") : "—"}</p>
            {bestFor && (
              <p className="mt-8 max-w-lg leading-relaxed text-forest-100/80">
                <span className="text-sun">{o.bestFor}: </span>
                {bestFor}
              </p>
            )}
          </div>
          <dl className="reveal self-end md:col-span-5 md:col-start-8">
            {[
              [o.acidity, origin.acidity],
              [o.body, origin.body],
              [o.sweetness, origin.sweetness],
            ].map(([label, v]) => (
              <div key={label as string} className="flex items-center justify-between gap-6 border-t border-white/15 py-5">
                <dt className="font-display text-2xl">{label}</dt>
                <dd>
                  <Meter value={v as number | null} label={label as string} />
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* ---------- Spec sheet ---------- */}
      <section className="wrap py-24 md:py-32">
        <div className="grid gap-10 md:grid-cols-12 md:gap-8">
          <div className="reveal md:col-span-4">
            <div className="section-rule">
              <p className="eyebrow">{t.coffees.specs}</p>
            </div>
            <p className="mt-8 max-w-xs text-sm leading-relaxed text-ink-mute">{o.typicalNote}</p>
          </div>
          <dl className="reveal border-t border-line md:col-span-7 md:col-start-6">
            {specs.map(([k, v]) => (
              <div key={k} className="grid grid-cols-[7.5rem_1fr] gap-4 border-b border-line py-4 text-[0.95rem] sm:grid-cols-[10rem_1fr] sm:gap-6 md:grid-cols-[13rem_1fr]">
                <dt className="text-ink-mute">{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* ---------- Coffees ---------- */}
      <section id="lots" className="bg-mist py-24 md:py-32">
        <div className="wrap">
          <div className="reveal flex flex-wrap items-end justify-between gap-6">
            <h2 className="font-display text-display-md text-balance">{fmt(o.coffeesFrom, { origin: name })}</h2>
            <TextLink to={href(locale, "/coffees")}>{t.coffees.title}</TextLink>
          </div>
          {lots.length > 0 ? (
            <ul className="mt-14 border-b border-line md:mt-20">
              {lots.map((c, i) => (
                <CoffeeRow key={c.id} coffee={c} locale={locale} t={t} index={i} />
              ))}
            </ul>
          ) : (
            <div className="reveal mt-14 border-t border-line pt-8 md:mt-20">
              <p className="max-w-xl leading-relaxed text-ink-soft">{o.noCoffees}</p>
            </div>
          )}
          <Link href={samplesHref} className="btn btn-primary mt-12">
            {fmt(o.samplesFrom, { origin: name })} <Arrow />
          </Link>
        </div>
      </section>

      {/* ---------- Other regions ---------- */}
      {others.length > 0 && (
        <section className="wrap py-24 md:py-32">
          <div className="section-rule reveal">
            <p className="eyebrow">{o.otherRegions}</p>
          </div>
          <ul className="snap-row -mx-[var(--gutter)] mt-10 flex gap-5 overflow-x-auto px-[var(--gutter)] pb-2">
            {others.map((x) => (
              <li key={x.id} className="group relative w-[62vw] shrink-0 sm:w-[34vw] lg:w-[calc((100%-6.25rem)/5)]">
                <div className="photo photo-zoom aspect-[4/5]">
                  {x.image && <Image src={x.image} alt="" fill sizes="(min-width: 1024px) 18vw, 60vw" className="object-cover" />}
                </div>
                <h3 className="mt-4 font-display text-2xl">
                  <Link href={href(locale, `/origins/${x.slug}`)} className="after:absolute after:inset-0">
                    {tr(x.name, locale)}
                  </Link>
                </h3>
                <p className="mt-1 text-sm text-ink-mute">
                  <Altitude min={x.altitudeMin} max={x.altitudeMax} unit={t.common.masl} />
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}

      <TrayBar label={t.coffees.tray} cta={t.coffees.trayCta} clearLabel={t.coffees.trayClear} contactHref={href(locale, "/contact")} />
    </>
  );
}
