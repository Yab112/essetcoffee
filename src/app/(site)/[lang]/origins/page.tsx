import type { Metadata } from "next";
import { Img } from "@/components/site/img";
import Link from "next/link";
import { EthiopiaMap } from "@/components/site/ethiopia-map";
import { Altitude, harvestWindow, Meter, PageIntro, Rich, TextLink } from "@/components/site/parts";
import { getOrigins } from "@/lib/data/site";
import { fmt, getDictionary, LOCALE_META, LOCALES, resolveLocale, splitNotes, tr } from "@/lib/i18n";
import { href } from "@/lib/i18n/paths";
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

      <section className="wrap pb-16 md:pb-24">
        <ol className="space-y-16 md:space-y-24">
          {origins.map((o, i) => {
            const flip = i % 2 === 1;
            const url = href(locale, `/origins/${o.slug}`);
            const profile = splitNotes(o.profile, locale);
            return (
              <li key={o.id} className="grid items-center gap-10 md:grid-cols-12 md:gap-8">
                <Link
                  href={url}
                  tabIndex={-1}
                  aria-hidden
                  className={cn(
                    "group reveal-img photo photo-zoom aspect-[4/3] md:col-span-7",
                    flip && "md:order-2 md:col-start-6",
                  )}
                >
                  {o.image && (
                    <Img src={o.image} fill sizes="(min-width: 768px) 58vw, 100vw" className="object-cover" />
                  )}
                </Link>
                <div className={cn("reveal md:col-span-4", flip ? "md:order-1 md:col-start-1" : "md:col-start-9")}>
                  <p className="num eyebrow">{String(i + 1).padStart(2, "0")}</p>
                  <h2 className="mt-4 font-display text-display-md">
                    <Link href={url}>{tr(o.name, locale)}</Link>
                  </h2>
                  <p className="mt-6 leading-relaxed text-ink-soft">{tr(o.summary, locale)}</p>
                  <dl className="mt-8 divide-y divide-line border-y border-line text-sm">
                    <div className="flex justify-between gap-6 py-3">
                      <dt className="text-ink-mute">{t.common.altitude}</dt>
                      <dd>
                        <Altitude min={o.altitudeMin} max={o.altitudeMax} unit={t.common.masl} />
                      </dd>
                    </div>
                    <div className="flex justify-between gap-6 py-3">
                      <dt className="text-ink-mute">{t.origins.harvestWindow}</dt>
                      <dd>{harvestWindow(o.harvestMonths, t.months)}</dd>
                    </div>
                    {o.grades && (
                      <div className="flex justify-between gap-6 py-3">
                        <dt className="text-ink-mute">{t.origins.grades}</dt>
                        <dd className="num">{o.grades}</dd>
                      </div>
                    )}
                    {profile.length > 0 && (
                      <div className="flex justify-between gap-6 py-3">
                        <dt className="shrink-0 text-ink-mute">{t.origins.profile}</dt>
                        <dd className="text-end">{profile.join(" · ")}</dd>
                      </div>
                    )}
                  </dl>
                  <TextLink to={url} className="mt-8">
                    {t.common.learnMore}
                  </TextLink>
                </div>
              </li>
            );
          })}
        </ol>
      </section>
    </>
  );
}
