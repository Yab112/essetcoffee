import type { Metadata } from "next";
import { Img } from "@/components/site/img";
import Link from "next/link";
import { EthiopiaMap } from "@/components/site/ethiopia-map";
import { Altitude, harvestWindow, Meter, PageIntro, Rich, TextLink } from "@/components/site/parts";
import { getOrigins } from "@/lib/data/site";
import { fmt, getDictionary, LOCALE_META, LOCALES, resolveLocale, splitNotes, tr, type Dictionary } from "@/lib/i18n";
import type { Locale } from "@eset/shared/i18n/config";
import type { Origin } from "@eset/shared/types/content";
import { Arrow } from "@/components/site/icons";
import { href } from "@eset/shared/i18n/paths";
import { cn } from "@/lib/utils";

export async function generateMetadata({ params }: PageProps<"/[lang]/origins">): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const t = await getDictionary(locale);
  return {
    title: t.origins.title,
    description: t.origins.intro,
    alternates: {
      canonical: href(locale, "/origins"),
      languages: Object.fromEntries(LOCALES.map((l) => [LOCALE_META[l].htmlLang, href(l, "/origins")])),
    },
  };
}

export default async function OriginsPage({ params }: PageProps<"/[lang]/origins">) {
  const locale = await resolveLocale(params);
  const [t, origins] = await Promise.all([getDictionary(locale), getOrigins()]);
  // Varied rhythm: two headline regions (first in the admin's order) get a full-width photo; the rest a list.
  const featured = origins.slice(0, 2);
  const others = origins.slice(2);

  return (
    <>
      <PageIntro label={t.nav.origins} title={t.origins.title} body={t.origins.intro} />

      {/* ---------- Map and comparison: the overview a buyer scans first ---------- */}
      <section className="wrap pb-16 md:pb-24">
        <div className="grid gap-12 md:grid-cols-12 md:gap-8">
          {/* Centred against the table, with a line of context underneath. */}
          <div className="reveal min-w-0 md:col-span-4 md:self-center">
            <EthiopiaMap
              regions={origins.map((o) => ({ name: tr(o.name, locale), lat: o.lat, lng: o.lng }))}
              labels="numbers"
              className="w-full"
            />
            <p className="mt-6 max-w-sm border-t border-line pt-4 text-sm leading-relaxed text-ink-soft">
              {fmt(t.origins.mapCaption, {
                min: Math.min(...origins.map((o) => o.altitudeMin ?? Infinity)).toLocaleString("en-US"),
                max: Math.max(...origins.map((o) => o.altitudeMax ?? 0)).toLocaleString("en-US"),
              })}
            </p>
          </div>
          <div className="reveal min-w-0 md:col-span-8">
            <div className="section-rule">
              <p className="eyebrow">{t.origins.region}</p>
            </div>
            <h2 className="mt-8 font-display text-display-sm">
              <Rich text={t.origins.compareTitle} />
            </h2>
            <p className="mt-3 max-w-xl text-ink-soft">{t.origins.compareBody}</p>
            <div className="-mx-[var(--gutter)] mt-8 overflow-x-auto px-[var(--gutter)] md:mx-0 md:px-0">
              <table className="w-full min-w-[46rem] text-sm">
                <thead>
                  <tr className="border-b border-line text-start text-xs text-ink-mute">
                    <th className="py-3 pe-4 text-start font-medium">{t.origins.region}</th>
                    <th className="py-3 pe-4 text-start font-medium">{t.common.altitude}</th>
                    <th className="py-3 pe-4 text-start font-medium">{t.origins.processes}</th>
                    <th className="py-3 pe-4 text-start font-medium">{t.origins.grades}</th>
                    <th className="py-3 pe-4 text-start font-medium">{t.origins.acidity}</th>
                    <th className="py-3 text-start font-medium">{t.origins.body}</th>
                  </tr>
                </thead>
                <tbody>
                  {origins.map((o, i) => (
                    <tr key={o.id} className="group relative border-b border-line hover:bg-mist/60">
                      <th scope="row" className="py-3.5 pe-4 text-start font-display text-xl font-normal">
                        <Link href={href(locale, `/origins/${o.slug}`)} className="flex items-baseline gap-3 after:absolute after:inset-0">
                          <span className="num w-4 font-sans text-xs font-bold text-forest">{i + 1}</span>
                          <span className="group-hover:underline">{tr(o.name, locale)}</span>
                        </Link>
                      </th>
                      <td className="py-3.5 pe-4 whitespace-nowrap text-ink-soft">
                        <Altitude min={o.altitudeMin} max={o.altitudeMax} unit="m" />
                      </td>
                      <td className="py-3.5 pe-4 text-ink-soft">
                        {o.processes.map((p) => t.process[p as keyof typeof t.process] ?? p).join(", ") || "—"}
                      </td>
                      <td className="num py-3.5 pe-4 text-ink-soft">{o.grades ?? "—"}</td>
                      <td className="py-3.5 pe-4">
                        <Meter value={o.acidity} label={t.origins.acidity} />
                      </td>
                      <td className="py-3.5">
                        <Meter value={o.body} label={t.origins.body} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-4 text-xs text-ink-mute">{t.origins.typicalNote}</p>
          </div>
        </div>
      </section>

      {/* ---------- The regions: the first two (admin order) as full-width features, the rest as a ruled list ---------- */}
      {featured.map((o, i) => {
        const url = href(locale, `/origins/${o.slug}`);
        return (
          <section key={o.id} className={cn("pb-16 md:pb-24", i === 0 && "border-t border-line pt-16 md:pt-24")}>
            <Link href={url} tabIndex={-1} aria-hidden className="group block">
              <div className="wrap">
                <div className="reveal-img photo photo-zoom relative isolate aspect-[4/3] text-paper md:aspect-[21/9]">
                  {o.image && <Img src={o.image} fill sizes="100vw" className="object-cover" />}
                  <div className="absolute inset-0 bg-[linear-gradient(180deg,rgb(7_29_23/0)_45%,rgb(7_29_23/0.75)_100%)]" />
                  <div className="absolute inset-x-0 bottom-0 flex items-end gap-5 p-6 md:p-10">
                    <span className="num font-display text-2xl text-sun italic md:text-3xl">{String(i + 1).padStart(2, "0")}</span>
                    <span className="font-display text-display-lg leading-none">{tr(o.name, locale)}</span>
                  </div>
                </div>
              </div>
            </Link>
            <div className="wrap mt-8 grid gap-8 md:mt-10 md:grid-cols-12">
              <div className="reveal md:col-span-5">
                <h2 className="sr-only">{tr(o.name, locale)}</h2>
                <p className="text-lead text-ink-soft">{tr(o.summary, locale)}</p>
                <TextLink to={url} className="mt-8">
                  {t.common.learnMore}
                </TextLink>
              </div>
              <div className="reveal md:col-span-6 md:col-start-7">
                <RegionFacts o={o} t={t} locale={locale} />
              </div>
            </div>
          </section>
        );
      })}

      {others.length > 0 && (
        <section className="wrap pb-16 md:pb-24">
          <ol className="border-t border-line" data-stagger>
            {others.map((o, j) => {
              const url = href(locale, `/origins/${o.slug}`);
              return (
                <li key={o.id} className="group relative grid gap-6 border-b border-line py-8 md:grid-cols-12 md:gap-8 md:py-10">
                  {o.image && (
                    <div className="photo photo-zoom aspect-[16/10] md:col-span-3 md:aspect-[4/3]">
                      <Img src={o.image} fill sizes="(min-width: 768px) 22vw, 100vw" className="object-cover" />
                    </div>
                  )}
                  <div className={cn(o.image ? "md:col-span-4" : "md:col-span-7")}>
                    <p className="num font-display text-xl text-sun italic">{String(featured.length + j + 1).padStart(2, "0")}</p>
                    <h2 className="mt-2 font-display text-display-sm">
                      <Link href={url} className="after:absolute after:inset-0 group-hover:underline">
                        {tr(o.name, locale)}
                      </Link>
                    </h2>
                    <p className="mt-4 leading-relaxed text-ink-soft">{tr(o.summary, locale)}</p>
                    <span className="mt-6 inline-flex items-center gap-2 text-[0.95rem] font-semibold">
                      <span className="link-static">{t.common.learnMore}</span> <Arrow />
                    </span>
                  </div>
                  <div className="md:col-span-5 md:col-start-8">
                    <RegionFacts o={o} t={t} locale={locale} compact />
                  </div>
                </li>
              );
            })}
          </ol>
        </section>
      )}
    </>
  );
}

/** Altitude, harvest window, grades and profile as a ruled list. */
function RegionFacts({ o, t, locale, compact }: { o: Origin; t: Dictionary; locale: Locale; compact?: boolean }) {
  const profile = splitNotes(o.profile, locale);
  const hasAltitude = !!(o.altitudeMin || o.altitudeMax);
  const harvest = o.harvestMonths.length ? harvestWindow(o.harvestMonths, t.months) : null;
  const rows: [string, React.ReactNode][] = [];
  if (hasAltitude) rows.push([t.common.altitude, <Altitude key="a" min={o.altitudeMin} max={o.altitudeMax} unit={t.common.masl} />]);
  if (harvest) rows.push([t.origins.harvestWindow, harvest]);
  if (o.grades) rows.push([t.origins.grades, <span key="g" className="num">{o.grades}</span>]);
  if (profile.length) rows.push([t.origins.profile, profile.join(" · ")]);
  return (
    <dl className={cn("divide-y divide-line border-y border-line text-sm", compact && "md:border-t-0")}>
      {rows.map(([k, v]) => (
        <div key={k} className={cn("flex justify-between gap-6", compact ? "py-2.5" : "py-3.5")}>
          <dt className="shrink-0 text-ink-mute">{k}</dt>
          <dd className="text-end">{v}</dd>
        </div>
      ))}
    </dl>
  );
}
