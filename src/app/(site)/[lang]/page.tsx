import Link from "next/link";
import { Arrow, ArrowUpRight } from "@/components/site/icons";
import { EthiopiaMap } from "@/components/site/ethiopia-map";
import { Img } from "@/components/site/img";
import { LeafBackdrop } from "@/components/site/leaf-backdrop";
import {
  Altitude,
  CoffeeTable,
  harvestWindow,
  Meter,
  Rich,
  SectionHead,
  TextLink,
} from "@/components/site/parts";
import { TrayBar } from "@/components/site/sample-tray";
import { WorldRoutes } from "@/components/site/world-routes";
import { getCoffees, getOrigins, getPosts, getSettings } from "@/lib/data/site";
import { fmt, getDictionary, resolveLocale, splitNotes, tr } from "@/lib/i18n";
import { href } from "@/lib/i18n/paths";
import { getMedia } from "@/lib/content/media";

export default async function HomePage({ params }: PageProps<"/[lang]">) {
  const locale = await resolveLocale(params);
  const [t, coffees, origins, posts, settings, m] = await Promise.all([
    getDictionary(locale),
    getCoffees(),
    getOrigins(),
    getPosts(),
    getSettings(),
    getMedia(),
  ]);
  const h = t.home;
  const featured = (
    coffees.filter((c) => c.featured).length
      ? coffees.filter((c) => c.featured)
      : coffees
  ).slice(0, 5);
  const facts = settings.facts;
  const lotsOnOffer = coffees.filter((c) => c.status !== "sold_out").length;
  const latest = posts[0];
  // Company milestones from Settings, then every dated post, oldest first.
  const timeline: {
    year: string;
    text: string;
    place?: string | null;
    href?: string;
  }[] = [
    { year: String(facts.tradingSince), text: t.journal.mTrading },
    { year: String(facts.coffeeSince), text: t.journal.mCoffee },
    ...posts
      .filter((p) => p.eventDate)
      .sort((x, y) => x.eventDate!.localeCompare(y.eventDate!))
      .map((p) => ({
        year: p.eventDate!.slice(0, 4),
        text: tr(p.title, locale),
        place: p.location,
        href: href(locale, `/journal/${p.slug}`),
      })),
  ];
  const lotsByOrigin = new Map<string, number>();
  for (const c of coffees)
    if (c.originId && c.status !== "sold_out")
      lotsByOrigin.set(c.originId, (lotsByOrigin.get(c.originId) ?? 0) + 1);

  return (
    <>
      {/* ---------- Hero ---------- */}
      <section
        data-hero
        className="relative isolate flex min-h-[92svh] items-end overflow-hidden bg-forest-950 text-paper"
      >
        <div className="hero-photo absolute inset-0 -z-10">
          <Img
            src={m["home.hero"]}
            fill
            priority
            sizes="100vw"
            className="object-cover object-[50%_40%]"
          />
          <div className="absolute inset-0 bg-[linear-gradient(180deg,rgb(7_29_23/0.55)_0%,rgb(7_29_23/0.05)_30%,rgb(7_29_23/0.25)_55%,rgb(7_29_23/0.88)_100%)]" />
        </div>
        <div className="wrap pt-[calc(var(--header-h)+3rem)] pb-10 md:pb-14">
          <div className="hero-in max-w-[64rem]">
            <p className="eyebrow text-paper/75!">{h.heroEyebrow}</p>
            <h1 className="mt-6 font-display text-display-xl text-balance">
              <Rich text={h.heroTitle} />
            </h1>
            <p className="mt-8 max-w-xl text-lead text-paper/85">
              {h.heroBody}
            </p>
            <div className="mt-10 flex flex-wrap gap-3">
              <Link href={href(locale, "/coffees")} className="btn btn-light">
                {h.heroPrimary} <Arrow />
              </Link>
              <Link
                href={href(locale, "/contact?type=sample")}
                className="btn btn-outline text-paper"
              >
                {h.heroSecondary}
              </Link>
            </div>
          </div>
          <div className="mt-12 flex items-end justify-between gap-6 border-t border-white/20 pt-5 text-xs text-paper/70 md:mt-16">
            <p>{h.heroCaption}</p>
          </div>
        </div>
      </section>

      {/* ---------- Facts: dark, so the hero flows straight into it ---------- */}
      <section className="relative isolate overflow-hidden bg-forest-950 text-paper">
        <LeafBackdrop src={m["home.facts"]} />
        <div className="wrap">
          <dl className="grid grid-cols-2 md:grid-cols-4">
            {[
              {
                v: String(facts.tradingSince),
                l: h.factsTrading,
                prefix: t.common.since,
              },
              {
                v: String(facts.coffeeSince),
                l: h.factsCoffee,
                prefix: t.common.since,
              },
              { v: String(facts.farmHectares), l: h.factsFarm },
              { v: h.factsOfficesValue, l: h.factsOffices, small: true },
            ].map((f, i) => (
              <div
                key={f.l}
                className={`reveal py-10 md:py-14 ${i % 2 === 1 ? "ps-6 md:ps-8" : ""} ${i > 0 ? "md:border-s md:border-white/12 md:ps-8" : ""} ${i < 2 ? "border-b border-white/12 md:border-b-0" : ""}`}
              >
                <dt className="eyebrow text-forest-300!">
                  {f.prefix ? `${f.prefix} · ${f.l}` : f.l}
                </dt>
                <dd
                  className={`num mt-4 font-display ${f.small ? "text-[1.6rem] leading-tight italic md:text-[2rem]" : "text-[3.2rem] leading-none md:text-[4.5rem]"}`}
                >
                  {f.v}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* ---------- Intro: photo to the edge of the screen, the story beside it ---------- */}
      <section className="grid md:min-h-[40rem] md:grid-cols-2">
        <div className="reveal-img photo relative aspect-[4/3] md:aspect-auto">
          <Img
            src={m["home.intro"]}
            fill
            sizes="(min-width: 768px) 50vw, 100vw"
            className="object-cover"
          />
          <div className="photo absolute end-6 bottom-6 hidden aspect-square w-[34%] border-[6px] border-paper lg:block">
            <Img
              src={m["home.introInset"]}
              fill
              sizes="18vw"
              className="object-cover"
            />
          </div>
        </div>
        <div className="flex items-center px-[var(--gutter)] py-14 md:px-12 md:py-20 lg:px-20 xl:px-24">
          <div className="max-w-xl">
            <p className="reveal eyebrow mb-6">{h.introLabel}</p>
            <h2 className="reveal font-display text-display-md text-balance">
              <Rich text={h.introTitle} />
            </h2>
            <div className="reveal mt-6 max-w-xl space-y-4">
              <p className="text-lead">{h.introBody1}</p>
              <p className="leading-relaxed text-ink-soft">{h.introBody2}</p>
            </div>
            <ul className="reveal mt-10 grid gap-6 border-t border-line pt-8 sm:grid-cols-3 sm:gap-6">
              {h.introPoints.map((pt) => (
                <li key={pt.title}>
                  <p className="font-display text-xl leading-tight">
                    {pt.title}
                  </p>
                  <p className="mt-2 text-sm leading-relaxed text-ink-soft">
                    {pt.body}
                  </p>
                </li>
              ))}
            </ul>
            <div className="reveal mt-10 flex flex-wrap items-center justify-between gap-6 border-t border-line pt-6">
              <TextLink to={href(locale, "/about")}>{h.introLink}</TextLink>
              <p className="flex items-baseline gap-3">
                <span
                  aria-hidden
                  className="font-display text-3xl text-forest"
                >
                  {h.introWordNative}
                </span>
                <span className="text-sm text-ink-mute">
                  <span className="font-display text-base text-ink italic">
                    {h.introWord}
                  </span>{" "}
                  — {h.introGloss}
                </span>
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ---------- Current offer: a photo band carries the title and count, the lot table follows ---------- */}
      <section className="bg-mist pb-14 md:pb-20">
        <div className="relative isolate overflow-hidden bg-forest-950 text-paper">
          <Img
            src={m["home.offer"]}
            fill
            quality={50}
            sizes="100vw"
            className="-z-10 object-cover opacity-55"
          />
          <div className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,rgb(7_29_23/0.92)_0%,rgb(7_29_23/0.6)_55%,rgb(7_29_23/0.25)_100%)] rtl:bg-[linear-gradient(270deg,rgb(7_29_23/0.92)_0%,rgb(7_29_23/0.6)_55%,rgb(7_29_23/0.25)_100%)]" />
          <div className="wrap grid gap-8 py-12 md:grid-cols-12 md:items-end md:py-16">
            <div className="reveal md:col-span-7">
              <p className="eyebrow text-paper/70!">{h.offerLabel}</p>
              <h2 className="mt-4 font-display text-display-lg text-balance">
                <Rich text={h.offerTitle} />
              </h2>
              <p className="mt-5 max-w-md leading-relaxed text-paper/80">
                {h.offerBody}
              </p>
            </div>
            <div className="reveal flex items-end justify-between gap-6 border-t border-white/20 pt-5 md:col-span-4 md:col-start-9 md:border-t-0 md:border-s md:ps-8 md:pt-0">
              <div>
                <p className="num font-display text-[4rem] leading-none md:text-[5.5rem]">
                  {lotsOnOffer}
                </p>
                <p className="mt-2 text-sm text-paper/75">{h.offerNow}</p>
              </div>
              <TextLink to={href(locale, "/coffees")} className="text-paper">
                {h.offerAll}
              </TextLink>
            </div>
          </div>
        </div>
        <div className="wrap mt-2">
          <CoffeeTable coffees={featured} locale={locale} t={t} tone="mist" />
        </div>
      </section>

      {/* ---------- Origins: region explorer ---------- */}
      <section className="rx wrap py-14 md:py-20">
        {/* Which layer and map dot belong to which row: one rule per region. */}
        <style>
          {origins
            .map(
              (_, i) =>
                `.rx:has(.rx-list li:nth-child(${i + 1}):is(:hover,:focus-within)) [data-layer="${i + 1}"]{opacity:1;visibility:visible;transition-delay:0s}` +
                `.rx:has(.rx-list li:nth-child(${i + 1}):is(:hover,:focus-within)) [data-dot="${i + 1}"] .map-dot-core{fill:var(--color-sun);scale:1.6}`,
            )
            .join("") +
            `.rx:has(.rx-list li:is(:hover,:focus-within)) .rx-facts [data-layer="0"]{opacity:0;visibility:hidden}`}
        </style>
        <div className="grid gap-10 md:grid-cols-12 md:gap-8">
          <div className="md:col-span-6">
            <div className="section-rule reveal">
              <p className="eyebrow">{h.originsLabel}</p>
              <span className="num ms-auto font-display text-sm text-ink-mute italic">
                03
              </span>
            </div>
            <h2 className="reveal mt-8 font-display text-display-md text-balance">
              <Rich text={h.originsTitle} />
            </h2>
            <p className="reveal mt-4 max-w-md leading-relaxed text-ink-soft">
              {h.originsBody}
            </p>
            <ol className="rx-list mt-10">
              {origins.map((o, i) => {
                const n = lotsByOrigin.get(o.id) ?? 0;
                return (
                  <li key={o.id} className="border-t border-line last:border-b">
                    <Link
                      href={href(locale, `/origins/${o.slug}`)}
                      className="grid grid-cols-[1.5rem_1fr_auto] items-baseline gap-x-4 py-5 md:py-6"
                    >
                      <span className="num text-xs text-ink-mute">
                        {String(i + 1).padStart(2, "0")}
                      </span>
                      <span className="font-display text-[2rem] leading-none md:text-[2.6rem]">
                        {tr(o.name, locale)}
                      </span>
                      <span className="text-end text-sm text-ink-mute">
                        <Altitude
                          min={o.altitudeMin}
                          max={o.altitudeMax}
                          unit="m"
                        />
                      </span>
                      <span className="col-start-2 col-end-4 mt-2 text-sm text-ink-soft md:hidden">
                        {splitNotes(o.profile, locale).slice(0, 3).join(" · ")}
                        {n > 0 && (
                          <span className="text-forest">
                            {" "}
                            · {fmt(t.origins.lotsOnOffer, { n })}
                          </span>
                        )}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ol>
          </div>

          <div className="hidden md:col-span-6 md:col-start-7 md:block lg:col-span-5 lg:col-start-8">
            <div className="sticky top-[calc(var(--header-h)+2rem)]">
              <div className="rx-photos photo grid aspect-[4/3]">
                {/* Every region photo sits in the frame from the start, only
                    transparent (never display:none or visibility:hidden), so the
                    browser's lazy loader fetches them all as the section scrolls
                    near. By the time a name is hovered the photo is already there. */}
                <div className="rx-layer relative" data-layer="0">
                  <Img
                    src={m["home.regions"]}
                    fill
                    sizes="(min-width: 1024px) 34vw, 45vw"
                    className="object-cover"
                  />
                </div>
                {origins.map((o, i) => (
                  <div
                    key={o.id}
                    className="rx-layer relative"
                    data-layer={i + 1}
                  >
                    {o.image && (
                      <Img
                        src={o.image}
                        fill
                        sizes="(min-width: 1024px) 34vw, 45vw"
                        className="object-cover"
                      />
                    )}
                  </div>
                ))}
              </div>

              <div className="mt-6 grid grid-cols-[10rem_1fr] gap-6 lg:grid-cols-[13rem_1fr]">
                <EthiopiaMap
                  regions={origins.map((o) => ({
                    name: tr(o.name, locale),
                    lat: o.lat,
                    lng: o.lng,
                  }))}
                  labels="none"
                  dot={9}
                  className="w-full"
                />
                <div className="rx-facts grid">
                  <div className="rx-layer" data-layer="0">
                    <p className="eyebrow">{t.origins.atAGlance}</p>
                    <p className="mt-3 font-display text-2xl leading-snug">
                      {t.origins.intro.split(". ")[0]}.
                    </p>
                  </div>
                  {origins.map((o, i) => {
                    const n = lotsByOrigin.get(o.id) ?? 0;
                    return (
                      <div key={o.id} className="rx-layer" data-layer={i + 1}>
                        <p className="eyebrow">
                          {tr(o.zone, locale) || tr(o.name, locale)}
                        </p>
                        <p className="mt-2 font-display text-2xl leading-snug">
                          {splitNotes(o.profile, locale).join(" · ")}
                        </p>
                        <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-2 text-sm">
                          <dt className="text-ink-mute">
                            {t.origins.harvestWindow}
                          </dt>
                          <dd>{harvestWindow(o.harvestMonths, t.months)}</dd>
                          <dt className="text-ink-mute">
                            {t.origins.processes}
                          </dt>
                          <dd>
                            {o.processes
                              .map(
                                (p) =>
                                  t.process[p as keyof typeof t.process] ?? p,
                              )
                              .join(", ") || "—"}
                          </dd>
                          <dt className="text-ink-mute">{t.origins.grades}</dt>
                          <dd className="num">{o.grades ?? "—"}</dd>
                          <dt className="text-ink-mute">{t.origins.acidity}</dt>
                          <dd className="self-center">
                            <Meter
                              value={o.acidity}
                              label={t.origins.acidity}
                            />
                          </dd>
                          <dt className="text-ink-mute">{t.origins.body}</dt>
                          <dd className="self-center">
                            <Meter value={o.body} label={t.origins.body} />
                          </dd>
                        </dl>
                        <p
                          className={`mt-4 text-sm font-semibold ${n ? "text-forest" : "text-ink-mute"}`}
                        >
                          {n
                            ? fmt(t.origins.lotsOnOffer, { n })
                            : t.origins.noneOnOffer}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ---------- Journey: six stops along one line, cherry to container ---------- */}
      <section className="bg-forest text-paper">
        <div className="wrap py-14 md:py-20">
          <SectionHead
            label={h.journeyLabel}
            index={4}
            title={h.journeyTitle}
            tone="dark"
            action={
              <TextLink to={href(locale, "/quality")} className="text-paper">
                {t.nav.quality}
              </TextLink>
            }
          />
          <ol className="snap-row -mx-[var(--gutter)] mt-10 flex gap-5 overflow-x-auto px-[var(--gutter)] pb-2 md:mx-0 md:mt-12 md:grid md:grid-cols-3 md:gap-x-6 md:gap-y-10 md:overflow-visible md:px-0 md:pb-0 xl:grid-cols-6">
            {h.journey.map((step, i) => (
              <li
                key={step.title}
                className="reveal w-[64vw] shrink-0 sm:w-[40vw] md:w-auto"
              >
                <div className="flex items-center gap-3 text-sun">
                  <span className="num font-display text-xl italic">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span aria-hidden className="h-px flex-1 bg-white/20" />
                </div>
                <div className="photo mt-4 aspect-[4/5] bg-forest-900">
                  <Img
                    src={m[`home.journey${(i % 6) + 1}`]}
                    fill
                    sizes="(min-width: 1280px) 15vw, (min-width: 768px) 30vw, 64vw"
                    className="object-cover"
                  />
                </div>
                <h3 className="mt-4 font-display text-[1.45rem] leading-tight">
                  {step.title}
                </h3>
                <p className="mt-2 text-[0.9rem] leading-relaxed text-forest-100/80">
                  {step.body}
                </p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ---------- Calendar ---------- */}
      <section className="wrap py-14 md:py-20">
        <SectionHead
          label={h.calendarLabel}
          index={5}
          title={h.calendarTitle}
          body={h.calendarBody}
        />
        <HarvestCalendar
          months={t.months}
          rows={[
            {
              label: h.calendarRows.harvest,
              months: [10, 11, 12, 1],
              tone: "var(--color-cherry)",
            },
            {
              label: h.calendarRows.drying,
              months: [11, 12, 1, 2],
              tone: "var(--color-sun)",
            },
            {
              label: h.calendarRows.shipping,
              months: [2, 3, 4, 5, 6, 7, 8],
              tone: "var(--color-forest)",
            },
          ]}
        />
      </section>

      {/* ---------- Markets: routes out of Ethiopia ---------- */}
      <section className="overflow-hidden bg-forest-950 text-paper">
        <div className="wrap py-14 md:py-20">
          <SectionHead
            label={h.marketsLabel}
            index={6}
            title={h.marketsTitle}
            tone="dark"
          />
          <div className="reveal mt-10 md:mt-12">
            <WorldRoutes
              labels={h.markets.map((m) => m.name)}
              origin={h.mapOrigin}
            />
          </div>
          <ul className="mt-10 grid gap-x-8 gap-y-8 sm:grid-cols-2 md:mt-12 lg:grid-cols-4">
            {h.markets.map((m) => (
              <li key={m.name} className="reveal border-t border-white/15 pt-6">
                <h3 className="font-display text-[1.75rem] leading-tight">
                  {m.name}
                </h3>
                <p className="mt-3 text-[0.95rem] leading-relaxed text-forest-100/75">
                  {m.body}
                </p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ---------- Roasted ---------- */}
      <section className="bg-cream">
        <div className="wrap grid items-center gap-12 py-16 md:grid-cols-12 md:gap-8 md:py-24">
          <div className="reveal md:col-span-5">
            <div className="section-rule">
              <p className="eyebrow">{h.roastedLabel}</p>
              <span className="num ms-auto font-display text-sm text-ink-mute italic">
                07
              </span>
            </div>
            <h2 className="mt-8 font-display text-display-md text-balance">
              <Rich text={h.roastedTitle} />
            </h2>
            <p className="mt-6 max-w-md leading-relaxed text-ink-soft">
              {h.roastedBody}
            </p>
          </div>
          <div className="grid grid-cols-2 gap-4 md:col-span-6 md:col-start-7">
            <div className="reveal-img photo aspect-[3/4]">
              <Img
                src={m["home.roastery1"]}
                fill
                sizes="(min-width: 768px) 25vw, 50vw"
                className="object-cover"
              />
            </div>
            <div className="reveal-img photo mt-10 aspect-[3/4]">
              <Img
                src={m["home.roastery2"]}
                fill
                sizes="(min-width: 768px) 25vw, 50vw"
                className="object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* ---------- Journal: latest story, then the timeline that led here ---------- */}
      {latest && (
        <section className="wrap py-14 md:py-20">
          <SectionHead
            label={h.journalLabel}
            index={8}
            title={h.journalTitle}
            action={
              <TextLink to={href(locale, "/journal")}>
                {t.common.viewAll}
              </TextLink>
            }
          />

          <article className="reveal group relative mt-10 grid gap-8 md:mt-12 md:grid-cols-12 md:items-end md:gap-8">
            <div className="photo photo-zoom aspect-[16/10] md:col-span-7">
              {latest.cover && (
                <Img
                  src={latest.cover}
                  fill
                  sizes="(min-width: 768px) 58vw, 100vw"
                  className="object-cover"
                />
              )}
            </div>
            <div className="md:col-span-5 md:col-start-8">
              <p className="eyebrow">
                {t.journal.latest} · {t.journal.kinds[latest.kind]}
                {latest.location ? ` · ${latest.location}` : ""}
              </p>
              {latest.eventDate && (
                <p className="num mt-4 font-display text-[clamp(4.5rem,9vw,8.5rem)] leading-none text-forest italic">
                  {latest.eventDate.slice(0, 4)}
                </p>
              )}
              <h3 className="mt-6 font-display text-display-sm text-balance">
                <Link
                  href={href(locale, `/journal/${latest.slug}`)}
                  className="after:absolute after:inset-0"
                >
                  {tr(latest.title, locale)}
                </Link>
              </h3>
              <p className="mt-4 max-w-md leading-relaxed text-ink-soft">
                {tr(latest.excerpt, locale)}
              </p>
              <span className="mt-8 inline-flex items-center gap-2 text-[0.95rem] font-semibold">
                <span className="link-static">{t.journal.read}</span> <Arrow />
              </span>
            </div>
          </article>

          <div className="reveal mt-12 md:mt-16">
            <p className="eyebrow">{t.journal.timelineTitle}</p>
            <ol className="snap-row -mx-[var(--gutter)] mt-8 flex gap-6 overflow-x-auto px-[var(--gutter)] pb-2 md:mx-0 md:gap-8 md:overflow-visible md:px-0">
              {timeline.map((m) => (
                <li
                  key={`${m.year}-${m.text}`}
                  className="group relative w-[62vw] shrink-0 border-t border-line pt-6 sm:w-[38vw] md:w-auto md:flex-1"
                >
                  <span
                    aria-hidden
                    className="absolute -top-[5px] start-0 size-[9px] rounded-full bg-forest"
                  />
                  <p className="num font-display text-4xl text-forest">
                    {m.year}
                  </p>
                  {m.href ? (
                    <Link
                      href={m.href}
                      className="mt-3 block leading-snug font-medium after:absolute after:inset-0 group-hover:underline"
                    >
                      {m.text}
                    </Link>
                  ) : (
                    <p className="mt-3 leading-snug font-medium">{m.text}</p>
                  )}
                  {m.place && (
                    <p className="mt-1 text-sm text-ink-mute">{m.place}</p>
                  )}
                </li>
              ))}
              <li className="relative w-[70vw] shrink-0 bg-forest p-6 text-paper sm:w-[44vw] md:w-auto md:flex-[1.4]">
                <p className="font-display text-2xl leading-snug">
                  <Rich text={t.journal.meetTitle} />
                </p>
                <p className="mt-3 text-sm leading-relaxed text-forest-100/80">
                  {t.journal.meetBody}
                </p>
                <Link
                  href={href(locale, "/contact?type=meeting")}
                  className="mt-5 inline-flex items-center gap-2 text-sm font-semibold after:absolute after:inset-0"
                >
                  <span className="link-static">{t.journal.meetCta}</span>{" "}
                  <Arrow />
                </Link>
              </li>
            </ol>
          </div>
        </section>
      )}

      {/* ---------- CTA ---------- */}
      <section className="relative isolate overflow-hidden bg-forest-950 text-paper">
        <Img
          src={m["home.cta"]}
          fill
          quality={50}
          sizes="100vw"
          className="-z-10 object-cover opacity-35"
        />
        <div className="wrap py-16 md:py-24">
          <div className="reveal max-w-3xl">
            <h2 className="font-display text-display-lg text-balance">
              <Rich text={h.ctaTitle} />
            </h2>
            <p className="mt-8 max-w-xl text-lead text-paper/80">{h.ctaBody}</p>
            <div className="mt-10 flex flex-wrap gap-3">
              <Link
                href={href(locale, "/contact?type=sample")}
                className="btn btn-light"
              >
                {h.ctaPrimary} <Arrow />
              </Link>
              <Link
                href={href(locale, "/contact")}
                className="btn btn-outline text-paper"
              >
                {h.ctaSecondary} <ArrowUpRight />
              </Link>
            </div>
          </div>
        </div>
      </section>

      <TrayBar
        label={t.coffees.tray}
        cta={t.coffees.trayCta}
        clearLabel={t.coffees.trayClear}
        contactHref={href(locale, "/contact")}
      />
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
  // Bars are styled by `.cal-bar` in site.css; each cell only says whether it
  // is on and whether it joins its neighbours, to keep the markup small.
  return (
    <div className="reveal mt-10 overflow-x-auto md:mt-12">
      <table className="cal w-full min-w-[44rem] table-fixed border-collapse text-sm">
        <thead>
          <tr>
            <th className="w-44 md:w-52" />
            {months.map((m) => (
              <th
                key={m}
                scope="col"
                className="pb-4 text-center text-xs font-medium text-ink-mute"
              >
                {m}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr
              key={r.label}
              className="border-t border-line"
              style={{ "--tone": r.tone } as React.CSSProperties}
            >
              <th scope="row" className="pe-6 text-start font-medium">
                {r.label}
              </th>
              {months.map((m, i) => {
                const on = r.months.includes(i + 1);
                const join = [
                  r.months.includes(i === 0 ? 12 : i) && "prev",
                  r.months.includes(i === 11 ? 1 : i + 2) && "next",
                ]
                  .filter(Boolean)
                  .join(" ");
                return (
                  <td key={m}>
                    <div
                      className="cal-bar"
                      data-on={on || undefined}
                      data-join={(on && join) || undefined}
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
