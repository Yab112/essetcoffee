import type { Metadata } from "next";
import { Img } from "@/components/site/img";
import { PhotoHero, SectionHead } from "@/components/site/parts";
import { ClosingCta } from "@/components/site/about/closing-cta";
import { FarmToPort } from "@/components/site/about/farm-to-port";
import { Figures } from "@/components/site/about/figures";
import { HowToBuy } from "@/components/site/about/how-to-buy";
import { Licences } from "@/components/site/about/licences";
import { QualityControl } from "@/components/site/about/quality-control";
import { filledRows } from "@/components/site/about/rows";
import { Timeline, type Milestone } from "@/components/site/about/timeline";
import { getOrigins, getPosts, getSettings, getTeam, getYear } from "@/lib/data/site";
import { fmt, getDictionary, LOCALE_META, LOCALES, resolveLocale, tr } from "@/lib/i18n";
import { href } from "@eset/shared/i18n/paths";
import { getMedia } from "@/lib/content/media";

export async function generateMetadata({ params }: PageProps<"/[lang]/about">): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const t = await getDictionary(locale);
  return {
    title: t.about.title,
    description: t.about.intro,
    alternates: {
      canonical: href(locale, "/about"),
      languages: Object.fromEntries(LOCALES.map((l) => [LOCALE_META[l].htmlLang, href(l, "/about")])),
    },
  };
}

function MemberContact({ markets, email }: { markets?: string | null; email?: string | null }) {
  if (!markets && !email) return null;
  return (
    <div className="mt-4 space-y-1 text-sm">
      {markets && <p className="text-ink-mute">{markets}</p>}
      {email && (
        <a href={`mailto:${email}`} className="link">
          {email}
        </a>
      )}
    </div>
  );
}

export default async function AboutPage({ params }: PageProps<"/[lang]/about">) {
  const locale = await resolveLocale(params);
  const [t, en, team, settings, m, origins, posts, year] = await Promise.all([
    getDictionary(locale),
    getDictionary("en"),
    getTeam(),
    getSettings(),
    getMedia(),
    getOrigins(),
    getPosts(),
    getYear(),
  ]);
  const a = t.about;
  const e = t.export;
  const facts = settings.facts;
  const offices = settings.contact.offices;
  const cities = offices.map((o) => o.city).filter(Boolean);
  // "1,500–1,700 m" kept left to right inside Arabic text (else it reads 1,700–1,500).
  const altitude = `\u2066${facts.farmAltitude}\u2069`;

  // Timeline: the company's dates from Settings, every dated journal post, and
  // any rows the owner adds in the admin. Sorted oldest first by the timeline.
  const milestones: Milestone[] = [
    { year: String(facts.tradingSince), text: a.timelineTrading },
    { year: String(facts.coffeeSince), text: a.timelineCoffee },
    ...posts
      .filter((p) => p.eventDate)
      .map((p) => ({
        year: p.eventDate!.slice(0, 4),
        text: tr(p.title, locale),
        place: p.location,
        href: href(locale, `/journal/${p.slug}`),
      })),
    ...filledRows(a.timeline, en.about.timeline, "text").filter((r) => r.year),
  ];
  const stations = filledRows(a.stations, en.about.stations, "name");
  const licences = filledRows(a.licences, en.about.licences, "name");
  const markets = t.home.markets.map((x) => x.name);

  return (
    <>
      <PhotoHero label={t.nav.about} title={a.title} body={a.intro} image={m["about.hero"]} />

      {/* Story: the words first, the founder's photo full height beside them */}
      <section className="grid md:grid-cols-12">
        <div className="wrap py-14 md:col-span-7 md:py-20 md:pe-12 lg:pe-20">
          <div className="section-rule reveal">
            <p className="eyebrow">{a.storyLabel}</p>
          </div>
          <h2 className="reveal mt-8 max-w-2xl font-display text-display-md text-balance">{a.storyTitle}</h2>
          <div className="reveal mt-8 grid gap-6 lg:grid-cols-2 lg:gap-10">
            {a.story.map((p, i) => (
              <p key={i} className={i === 0 ? "text-lead lg:col-span-2" : "leading-relaxed text-ink-soft"}>
                {p}
              </p>
            ))}
          </div>
        </div>
        <div className="reveal-img photo relative aspect-[4/3] md:col-span-5 md:aspect-auto">
          <Img src={m["about.story"]} fill sizes="(min-width: 768px) 42vw, 100vw" className="object-cover" />
          <div className="photo absolute start-6 bottom-6 hidden aspect-[4/3] w-[42%] border-[6px] border-paper lg:block">
            <Img src={m["about.story2"]} fill sizes="18vw" className="object-cover" />
          </div>
        </div>
      </section>

      <Timeline label={a.timelineLabel} title={a.timelineTitle} milestones={milestones} today={{ label: a.timelineToday, text: a.timelineTodayText }} />

      <Figures
        label={a.numbersLabel}
        figures={[
          { value: year - facts.tradingSince, caption: fmt(a.numbersYears, { year: facts.tradingSince }) },
          { value: facts.farmHectares, caption: a.numbersHectares },
          { value: origins.length, caption: a.numbersRegions },
          { value: markets.length, caption: a.numbersMarkets },
          { value: offices.length, caption: fmt(a.numbersOffices, { cities: cities.map((c) => `\u2068${c}\u2069`).join(" · ") }) },
        ]}
      />

      <FarmToPort
        label={a.farmLabel}
        title={a.farmTitle}
        body={fmt(a.farmBody, { altitude })}
        map={{
          regions: origins.map((o) => ({ name: tr(o.name, locale), lat: o.lat, lng: o.lng })),
          farm: a.farmMap,
          farmNote: `${a.farmMapNote} · ${altitude}`,
          addis: e.routeFrom,
          addisNote: e.routeFromNote,
          port: e.routeVia,
          portNote: e.routeViaNote,
          onward: a.farmOnward,
          markets,
          caption: [a.farmMap, e.routeFrom, e.routeVia, ...markets].join(" → "),
        }}
        steps={a.farmSteps}
        photos={[m["home.journey3"], m["export.step5"]]}
        stations={stations}
        stationLabels={{ title: a.stationsTitle, name: a.stationsName, place: a.stationsPlace, process: a.stationsProcess }}
      />

      <QualityControl
        label={a.qualityLabel}
        title={a.qualityTitle}
        body={a.qualityBody}
        steps={a.quality}
        photo={m["export.hero"]}
        link={{ href: href(locale, "/quality"), label: a.qualityLink }}
      />

      {/* Values */}
      <section className="py-14 md:py-20">
        <div className="wrap grid gap-12 md:grid-cols-12 md:gap-8">
          <div className="md:col-span-4">
            <h2 className="reveal font-display text-display-md text-balance">{a.valuesTitle}</h2>
            <div className="reveal-img photo mt-8 hidden aspect-[4/3] md:block">
              <Img src={m["about.values"]} fill sizes="30vw" className="object-cover" />
            </div>
          </div>
          <ol className="grid gap-x-8 sm:grid-cols-2 md:col-span-8 md:col-start-5">
            {a.values.map((v, i) => (
              <li key={v.title} className="reveal border-t border-ink/60 pt-5 pb-8">
                <p className="num font-display text-sm text-ink-mute italic">{String(i + 1).padStart(2, "0")}</p>
                <h3 className="mt-3 font-display text-[1.75rem] leading-tight">{v.title}</h3>
                <p className="mt-3 max-w-md leading-relaxed text-ink-soft">{v.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Impact */}
      <section className="bg-cream">
        <div className="wrap grid items-center gap-12 py-16 md:grid-cols-12 md:gap-8 md:py-24">
          <div className="grid grid-cols-2 gap-4 md:col-span-6">
            <div className="reveal-img photo aspect-[3/4]">
              <Img src={m["about.impact1"]} fill sizes="(min-width: 768px) 25vw, 50vw" className="object-cover" />
            </div>
            <div className="reveal-img photo mt-10 aspect-[3/4]">
              <Img src={m["about.impact2"]} fill sizes="(min-width: 768px) 25vw, 50vw" className="object-cover" />
            </div>
          </div>
          <div className="reveal md:col-span-5 md:col-start-8">
            <p className="eyebrow">{a.impactLabel}</p>
            <h2 className="mt-5 font-display text-display-md text-balance">{a.impactTitle}</h2>
            <p className="mt-8 max-w-md text-lead text-ink-soft">{a.impactBody}</p>
          </div>
        </div>
      </section>

      {/* Team */}
      {team.length > 0 && (
        <section className="wrap py-14 md:py-20">
          <SectionHead label={t.nav.about} title={a.teamTitle} />
          {/* People with a photo get a portrait row; the rest a ruled list, never an empty photo box. */}
          {team.some((m) => m.photo) && (
            <ul className="mt-10 space-y-12 md:mt-12 md:space-y-16">
              {team
                .filter((m) => m.photo)
                .map((m) => (
                  <li key={m.id} className="reveal grid gap-6 md:grid-cols-12 md:items-end md:gap-8">
                    <div className="photo aspect-[4/5] md:col-span-4">
                      <Img src={m.photo!} alt={m.name} fill sizes="(min-width: 768px) 30vw, 100vw" className="object-cover" />
                    </div>
                    <div className="md:col-span-6 md:col-start-6 md:pb-4">
                      <p className="eyebrow">{tr(m.role, locale)}</p>
                      <h3 className="mt-3 font-display text-display-sm">{m.name}</h3>
                      {tr(m.bio, locale) && <p className="mt-5 max-w-xl text-lead text-ink-soft">{tr(m.bio, locale)}</p>}
                      <MemberContact markets={m.markets} email={m.email} />
                    </div>
                  </li>
                ))}
            </ul>
          )}
          {team.some((m) => !m.photo) && (
            <ul className="mt-12 grid gap-x-8 border-t border-line sm:grid-cols-2 md:mt-16 lg:grid-cols-3" data-stagger>
              {team
                .filter((m) => !m.photo)
                .map((m) => (
                  <li key={m.id} className="border-b border-line py-7">
                    <h3 className="font-display text-[1.6rem] leading-tight">{m.name}</h3>
                    <p className="eyebrow mt-2">{tr(m.role, locale)}</p>
                    {tr(m.bio, locale) && <p className="mt-4 max-w-md leading-relaxed text-ink-soft">{tr(m.bio, locale)}</p>}
                    <MemberContact markets={m.markets} email={m.email} />
                  </li>
                ))}
            </ul>
          )}
        </section>
      )}

      <Licences
        label={a.licencesLabel}
        title={a.licencesTitle}
        rows={licences}
        cols={{ name: a.licencesName, issuer: a.licencesIssuer, number: a.licencesNumber, valid: a.licencesValid, doc: a.licencesDoc, pdf: a.licencesPdf }}
      />

      <HowToBuy
        label={a.buyLabel}
        title={a.buyTitle}
        ship={{ title: a.buyShipTitle, body: a.buyShipBody, markets, route: [e.routeFrom, e.routeVia, e.routeTo] }}
        order={{ title: a.buyOrderTitle, steps: e.steps.map((x) => x.title), terms: [0, 1, 4, 5].map((i) => e.terms[i]).filter(Boolean) }}
        links={{
          exportHref: href(locale, "/export"),
          exportLabel: a.buyExport,
          samplesHref: href(locale, "/contact?type=sample"),
          samplesLabel: t.nav.requestSamples,
        }}
      />

      {/* Offices */}
      {settings.contact.offices.length > 0 && (
        <section className="border-t border-line">
          <div className="wrap grid gap-12 py-16 md:grid-cols-12 md:gap-8 md:py-24">
            <h2 className="reveal font-display text-display-md md:col-span-4">{a.officesTitle}</h2>
            <ul className="grid gap-px bg-line sm:grid-cols-2 md:col-span-7 md:col-start-6">
              {settings.contact.offices.map((o) => (
                <li key={o.city} className="reveal bg-paper py-8 sm:pe-8 sm:[&:nth-child(even)]:ps-8">
                  <p className="font-display text-[2.4rem] leading-none">{o.city}</p>
                  <p className="mt-3 text-ink-soft">{o.country}</p>
                  {o.address && <p className="mt-3 text-sm whitespace-pre-line text-ink-mute">{o.address}</p>}
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
      <ClosingCta
        title={a.ctaTitle}
        body={a.ctaBody}
        primary={{ href: href(locale, "/contact?type=sample"), label: t.nav.requestSamples }}
        secondary={{ href: href(locale, "/meeting"), label: a.ctaMeeting }}
        officesLabel={a.ctaOffices}
        cities={cities}
      />
    </>
  );
}
