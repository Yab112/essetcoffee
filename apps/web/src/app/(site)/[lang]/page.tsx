import Link from "next/link";
import { Arrow, ArrowUpRight } from "@/components/site/icons";
import { HomeHero } from "@/components/site/home-hero";
import { RegionExplorer } from "@/components/site/region-explorer";
import { BagSection } from "@/components/site/bag/bag-section";
import { Img } from "@/components/site/img";
import {
  CoffeeTable,
  Rich,
  SectionHead,
  TextLink,
} from "@/components/site/parts";
import { TrayBar } from "@/components/site/sample-tray";
import { WorldRoutes } from "@/components/site/world-routes";
import { getCoffees, getOrigins, getPosts, getSettings } from "@/lib/data/site";
import { fmt, getDictionary, LOCALE_META, resolveLocale, tr } from "@/lib/i18n";
import { href } from "@eset/shared/i18n/paths";
import { getMedia, getMediaLists } from "@/lib/content/media";
import { HERO_INTRO, HERO_INTRO_AT } from "@/lib/hero-intro";

export default async function HomePage({ params }: PageProps<"/[lang]">) {
  const locale = await resolveLocale(params);
  const [t, coffees, origins, posts, settings, m, lists] = await Promise.all([
    getDictionary(locale),
    getCoffees(),
    getOrigins(),
    getPosts(),
    getSettings(),
    getMedia(),
    getMediaLists(),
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
  const onOffer = coffees.filter((c) => c.status !== "sold_out");
  const regionsOnOffer = new Set(onOffer.map((c) => c.originId).filter(Boolean)).size;
  const updatedAt = Math.max(0, ...coffees.map((c) => Date.parse(String(c.updatedAt)) || 0));
  const updated = updatedAt ? new Date(updatedAt) : null;
  // Lot codes on offer per region (count + "request samples" prefill).
  const lotsByOrigin = new Map<string, string[]>();
  for (const c of coffees)
    if (c.originId && c.status !== "sold_out")
      lotsByOrigin.set(c.originId, [...(lotsByOrigin.get(c.originId) ?? []), c.lotCode]);

  return (
    <>
      {/* ---------- Hero ---------- */}
      <HomeHero
        image={m["home.hero"]}
        slides={lists["home.heroSlides"]}
        intro={
          m["home.heroIntro"] === "off"
            ? undefined
            : {
                ...HERO_INTRO,
                places: [
                  { at: HERO_INTRO_AT.country, text: h.introCountry },
                  { at: HERO_INTRO_AT.region, text: h.introRegion },
                  { at: HERO_INTRO_AT.farm, text: h.introFarm },
                ],
                skipLabel: h.skipIntro,
              }
        }
        video={m["home.heroVideo"] || undefined}
        videoPortrait={m["home.heroVideoPortrait"] || undefined}
        eyebrow={h.heroEyebrow}
        title={h.heroTitle}
        line={fmt(h.heroLine, { ha: facts.farmHectares })}
        primary={{ href: href(locale, "/contact?type=sample"), label: h.heroSecondary }}
        secondary={{ href: href(locale, "/coffees"), label: h.heroPrimary }}
        facts={[
          fmt(h.railSince, { year: facts.tradingSince }),
          fmt(h.railFarm, { ha: facts.farmHectares }),
          h.railPlace,
          settings.contact.offices.map((o) => o.city).join(" · ") || h.factsOfficesValue,
        ].filter(Boolean)}
        scrollLabel={h.scrollCue}
        scrollTo="story"
        pauseLabel={h.videoPause}
        playLabel={h.videoPlay}
        slidesPauseLabel={h.slidesPause}
        slidesPlayLabel={h.slidesPlay}
      />

      {/* ---------- Intro: photo to the edge of the screen, the story beside it ---------- */}
      <section id="story" className="grid md:min-h-[40rem] md:grid-cols-2">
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

      {/* ---------- Current offer: light, the heading flows straight into the lot table ---------- */}
      <section className="bg-mist py-14 md:py-20">
        <div className="wrap">
          <div className="reveal grid gap-6 md:grid-cols-12 md:items-end">
            <div className="md:col-span-7">
              <div className="section-rule">
                <p className="eyebrow">{h.offerLabel}</p>
                <span className="num ms-auto font-display text-sm text-ink-mute italic">02</span>
              </div>
              <h2 className="mt-8 font-display text-display-md text-balance">
                <Rich text={h.offerTitle} />
              </h2>
              <p className="mt-4 max-w-xl leading-relaxed text-ink-soft">{h.offerBody}</p>
            </div>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-3 md:col-span-5 md:justify-end">
              <p className="num text-sm text-ink-soft">
                {fmt(h.offerMeta, {
                  n: lotsOnOffer,
                  r: regionsOnOffer,
                  date: updated ? new Intl.DateTimeFormat(LOCALE_META[locale].htmlLang, { day: "numeric", month: "short", year: "numeric" }).format(updated) : "—",
                })}
              </p>
              <TextLink to={href(locale, "/coffees")}>{h.offerAll}</TextLink>
            </div>
          </div>
          <div className="mt-8 md:mt-10">
            <CoffeeTable coffees={featured} locale={locale} t={t} tone="mist" />
          </div>
        </div>
      </section>

      {/* ---------- What's in the bag: pinned 3D, export sack and retail pouch ---------- */}
      <BagSection t={t} locale={locale} index={3} labelFront={m["home.bagLabelFront"] || undefined} labelBack={m["home.bagLabelBack"] || undefined} />

      {/* ---------- Origins: pinned region explorer ---------- */}
      <RegionExplorer origins={origins} lotsByOrigin={lotsByOrigin} locale={locale} t={t} />

      {/* ---------- Journey: six stops along one line, cherry to container ---------- */}
      <section className="bg-forest text-paper">
        <div className="wrap py-14 md:py-20">
          <SectionHead
            label={h.journeyLabel}
            index={5}
            title={h.journeyTitle}
            tone="dark"
            action={
              <TextLink to={href(locale, "/quality")} className="text-paper">
                {t.nav.quality}
              </TextLink>
            }
          />
          <ol data-stagger className="journey snap-row -mx-[var(--gutter)] mt-10 flex gap-5 overflow-x-auto px-[var(--gutter)] pb-2 md:mx-0 md:mt-12 md:grid md:grid-cols-3 md:gap-x-6 md:gap-y-10 md:overflow-visible md:px-0 md:pb-0 xl:grid-cols-6">
            {h.journey.map((step, i) => (
              <li
                key={step.title}
                className="journey-step w-[64vw] shrink-0 sm:w-[40vw] md:w-auto"
              >
                {/* The step's stretch of the route: it fills in as the step comes into view. */}
                <div className="flex items-center gap-3 text-sun">
                  <span className="journey-num num flex size-9 shrink-0 items-center justify-center rounded-full border border-sun font-display text-base italic">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span aria-hidden className="journey-seg h-px flex-1 bg-white/20" />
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
          index={6}
          title={h.calendarTitle}
          body={h.calendarBody}
        />
        <HarvestCalendar
          months={t.months}
          peakLabel={h.calendarPeak}
          shoulderLabel={h.calendarShoulder}
          legendLabel={h.calendarLegend}
          rows={[
            { label: h.calendarRows.harvest, mark: "cherry", peak: [11, 12], shoulder: [10, 1] },
            { label: h.calendarRows.drying, mark: "sun", peak: [12, 1], shoulder: [11, 2] },
            { label: h.calendarRows.shipping, mark: "ship", peak: [3, 4, 5, 6], shoulder: [2, 7, 8] },
          ]}
        />
      </section>

      {/* ---------- Markets: routes out of Ethiopia ---------- */}
      <section className="overflow-hidden bg-forest-950 text-paper">
        <div className="wrap py-14 md:py-20">
          <SectionHead
            label={h.marketsLabel}
            index={7}
            title={h.marketsTitle}
            tone="dark"
          />
          <div className="reveal mx-auto mt-10 max-w-[68rem] md:mt-12">
            <WorldRoutes
              labels={h.markets.map((m) => m.name)}
              origin={h.mapOrigin}
            />
          </div>
          <ul className="mt-8 grid gap-x-8 gap-y-8 sm:grid-cols-2 md:mt-10 lg:grid-cols-4">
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
                08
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
            index={9}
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
                  href={href(locale, "/meeting")}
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

type CalMark = "cherry" | "sun" | "ship";

/** Small hand-drawn marks for the calendar: filled for peak months, outlined for the shoulders. */
function Mark({ kind, full }: { kind: CalMark; full: boolean }) {
  const tone = kind === "cherry" ? "text-cherry" : kind === "sun" ? "text-sun-ink" : "text-forest";
  const fill = full ? "currentColor" : "none";
  return (
    <svg viewBox="0 0 24 24" className={`cal-mark ${tone}`} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" aria-hidden>
      {kind === "cherry" && (
        <>
          <path d="M12 9.5c0-3 1.2-5.2 3.6-6.5" strokeLinecap="round" />
          <path d="M15.6 3c-1.9-.4-3.6.3-4.4 1.7 1.8.6 3.4.1 4.4-1.7Z" fill={fill} />
          <circle cx="8.6" cy="15.2" r="4.6" fill={fill} />
          <circle cx="15.6" cy="15.8" r="4.2" fill={fill} />
        </>
      )}
      {kind === "sun" && (
        <>
          <circle cx="12" cy="12" r="4.4" fill={fill} />
          <path
            d="M12 2.5v2.6M12 18.9v2.6M2.5 12h2.6M18.9 12h2.6M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8"
            strokeLinecap="round"
          />
        </>
      )}
      {kind === "ship" && (
        <>
          <rect x="3" y="7" width="18" height="10.5" fill={fill} />
          <path d="M7.5 9v6.5M12 9v6.5M16.5 9v6.5" stroke={full ? "var(--color-paper)" : "currentColor"} strokeLinecap="round" />
        </>
      )}
    </svg>
  );
}

function HarvestCalendar({
  months,
  rows,
  peakLabel,
  shoulderLabel,
  legendLabel,
}: {
  months: string[];
  rows: { label: string; mark: CalMark; peak: number[]; shoulder: number[] }[];
  peakLabel: string;
  shoulderLabel: string;
  legendLabel: string;
}) {
  // Set like a printed almanac: month columns ruled in hairlines, one mark per
  // active month. Styles in site.css (`.cal`).
  return (
    <div className="reveal mt-10 md:mt-12">
      {/* Phones: the same almanac turned on its side, one month per row. */}
      <table className="cal cal-v w-full table-fixed border-collapse text-sm md:hidden">
        <thead>
          <tr>
            <th className="w-[4.5rem]" />
            {rows.map((r) => (
              <th key={r.label} scope="col" className="cal-vhead">
                <Mark kind={r.mark} full />
                <span className="mt-1.5 block">{r.label}</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {months.map((m, i) => (
            <tr key={m}>
              <th scope="row" className="cal-vmonth">
                {m}
              </th>
              {rows.map((r) => {
                const n = i + 1;
                const peak = r.peak.includes(n);
                const on = peak || r.shoulder.includes(n);
                return (
                  <td key={r.label} className="cal-cell">
                    {on ? (
                      <>
                        <Mark kind={r.mark} full={peak} />
                        <span className="sr-only">{peak ? peakLabel : shoulderLabel}</span>
                      </>
                    ) : (
                      <span aria-hidden className="cal-dot" />
                    )}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <div className="relative hidden overflow-x-auto pb-2 md:block">
        <table className="cal w-full min-w-[46rem] table-fixed border-collapse text-sm">
          <thead>
            <tr>
              <th className="w-44 md:w-56" />
              {months.map((m) => (
                <th key={m} scope="col" className="cal-month">
                  {m}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.label}>
                <th scope="row" className="cal-row">
                  <span className="flex items-center gap-3">
                    <Mark kind={r.mark} full />
                    {r.label}
                  </span>
                </th>
                {months.map((m, i) => {
                  const n = i + 1;
                  const peak = r.peak.includes(n);
                  const on = peak || r.shoulder.includes(n);
                  return (
                    <td key={m} className="cal-cell">
                      {on ? (
                        <>
                          <Mark kind={r.mark} full={peak} />
                          <span className="sr-only">{peak ? peakLabel : shoulderLabel}</span>
                        </>
                      ) : (
                        <span aria-hidden className="cal-dot" />
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-6 flex flex-wrap items-center gap-x-8 gap-y-3 text-xs text-ink-soft">
        <span className="eyebrow">{legendLabel}</span>
        <span className="flex items-center gap-2">
          <Mark kind="cherry" full />
          <Mark kind="sun" full />
          <Mark kind="ship" full />
          {peakLabel}
        </span>
        <span className="flex items-center gap-2">
          <Mark kind="cherry" full={false} />
          <Mark kind="sun" full={false} />
          <Mark kind="ship" full={false} />
          {shoulderLabel}
        </span>
      </div>
    </div>
  );
}
