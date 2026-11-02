import type { Metadata } from "next";
import { Img } from "@/components/site/img";
import { Altitude, PhotoHero, Rich, SectionHead, TextLink } from "@/components/site/parts";
import { getCoffees } from "@/lib/data/site";
import { getDictionary, LOCALE_META, LOCALES, resolveLocale, tr } from "@/lib/i18n";
import { href } from "@/lib/i18n/paths";
import { getMedia } from "@/lib/content/media";

export async function generateMetadata({ params }: PageProps<"/[lang]/quality">): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const t = await getDictionary(locale);
  return {
    title: t.quality.title,
    description: t.quality.intro,
    alternates: {
      canonical: href(locale, "/quality"),
      languages: Object.fromEntries(LOCALES.map((l) => [LOCALE_META[l].htmlLang, href(l, "/quality")])),
    },
  };
}

// Upper bound of each grade's defect range, in the order of the grades list.
const GRADE_MAX = [3, 12, 25, 45, 100];

export default async function QualityPage({ params }: PageProps<"/[lang]/quality">) {
  const locale = await resolveLocale(params);
  const [t, coffees, m] = await Promise.all([getDictionary(locale), getCoffees(), getMedia()]);
  const q = t.quality;
  // A real lot from the offer list as the traceability example: the first
  // featured lot that names its washing station or farm, else any lot.
  const example =
    coffees.find((c) => c.featured && c.locality) ?? coffees.find((c) => c.locality) ?? coffees.find((c) => c.featured) ?? coffees[0];

  return (
    <>
      <PhotoHero label={t.nav.quality} title={q.title} body={q.intro} image={m["quality.hero"]} />

      {/* Principles, each with a photo */}
      <section className="wrap py-14 md:py-20">
        <SectionHead label={t.nav.quality} title={q.principlesTitle} />
        <ol className="mt-10 grid gap-x-8 gap-y-14 sm:grid-cols-2 md:mt-12 lg:grid-cols-4">
          {q.principles.map((p, i) => (
            <li key={p.title} className="reveal">
              <div className="photo aspect-[4/5]">
                <Img src={m[`quality.principle${(i % 4) + 1}`]} fill sizes="(min-width: 1024px) 22vw, (min-width: 640px) 45vw, 100vw" className="object-cover" />
              </div>
              <h3 className="mt-6 border-t border-line pt-5 font-display text-[1.5rem] leading-tight">{p.title}</h3>
              <p className="mt-3 leading-relaxed text-ink-soft">{p.body}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Grades as a scale of defects */}
      <section className="bg-mist py-14 md:py-20">
        <div className="wrap">
          <SectionHead label={t.common.grade} title={q.gradingTitle} body={q.gradingBody} />
          <div className="reveal mt-10 md:mt-14">
            <div className="flex justify-between text-xs text-ink-mute">
              <span>{q.scaleLabel}</span>
              <span className="flex gap-5">
                <span className="flex items-center gap-2">
                  <span className="size-2 rounded-full bg-forest" />
                  {q.specialty}
                </span>
                <span className="flex items-center gap-2">
                  <span className="size-2 rounded-full bg-sun" />
                  {q.commercial}
                </span>
              </span>
            </div>
            <ol className="mt-6 border-t border-line">
              {q.grades.map((g, i) => {
                const from = i === 0 ? 0 : GRADE_MAX[i - 1] + 1;
                const to = GRADE_MAX[i];
                return (
                  <li key={g.grade} className="grid grid-cols-[3.5rem_1fr] items-center gap-x-5 gap-y-3 border-b border-line py-5 md:grid-cols-[6rem_1fr_minmax(0,22rem)] md:gap-x-8">
                    <span className="num font-display text-[2.2rem] leading-none md:text-[3rem]">{g.grade}</span>
                    {/* Bar: where this grade sits on a 0–100 defect axis */}
                    <div className="relative h-2.5 rounded-full bg-paper" dir="ltr">
                      <div
                        className={`absolute inset-y-0 rounded-full ${i < 2 ? "bg-forest" : "bg-sun"}`}
                        style={{ left: `${from}%`, width: `${Math.max(to - from, 2)}%` }}
                      />
                      <span className="num absolute top-4 text-[0.7rem] text-ink-mute" style={{ left: `${from}%` }}>
                        {from}–{to}
                      </span>
                    </div>
                    <p className="col-span-2 leading-relaxed text-ink-soft md:col-span-1">{g.body}</p>
                  </li>
                );
              })}
            </ol>
          </div>
        </div>
      </section>

      {/* Traceability with a real lot record */}
      <section className="bg-forest text-paper">
        <div className="wrap grid items-center gap-14 py-16 md:grid-cols-12 md:gap-8 md:py-24">
          <div className="reveal md:col-span-6">
            <p className="eyebrow text-forest-300!">{t.common.origin}</p>
            <h2 className="mt-5 font-display text-display-md text-balance">{q.traceTitle}</h2>
            <p className="mt-8 max-w-xl text-lead text-forest-100/85">{q.traceBody}</p>
            <TextLink to={href(locale, "/origins")} className="mt-10 text-paper">
              {t.nav.origins}
            </TextLink>
          </div>
          {example && (
            <div className="reveal md:col-span-5 md:col-start-8">
              <div className="bg-paper p-6 text-ink md:p-8">
                <div className="flex items-start justify-between gap-4 border-b border-line pb-5">
                  <div>
                    <p className="eyebrow">
                      <Rich text={q.passportTitle} />
                    </p>
                    <p className="num mt-2 font-display text-3xl">{example.lotCode}</p>
                  </div>
                </div>
                <dl className="divide-y divide-line text-sm">
                  {(
                    [
                      [t.common.origin, example.origin ? tr(example.origin.name, locale) : "—"],
                      [q.passportStation, example.locality ?? "—"],
                      [t.common.altitude, <Altitude key="a" min={example.altitudeMin} max={example.altitudeMax} unit={t.common.masl} />],
                      [t.common.process, t.process[example.process]],
                      [t.common.grade, `${example.grade} · ${t.tier[example.tier]}`],
                      [t.common.varieties, example.varieties ?? "—"],
                      [t.common.cropYear, example.cropYear ?? "—"],
                    ] as [string, React.ReactNode][]
                  ).map(([k, v]) => (
                    <div key={k} className="grid grid-cols-[9rem_1fr] gap-4 py-3">
                      <dt className="text-ink-mute">{k}</dt>
                      <dd>{v}</dd>
                    </div>
                  ))}
                </dl>
                <p className="mt-5 text-xs leading-relaxed text-ink-mute">{q.passportBody}</p>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Checks */}
      <section className="wrap py-14 md:py-20">
        <SectionHead label={t.nav.quality} title={q.checksTitle} />
        <ol className="mt-10 grid gap-px bg-line sm:grid-cols-2 lg:grid-cols-3 md:mt-12">
          {q.checks.map((c, i) => (
            <li key={c} className="reveal bg-paper p-6 md:p-8">
              <h3 className="font-display text-[1.6rem] leading-tight">{c}</h3>
              <p className="mt-3 text-sm leading-relaxed text-ink-soft">{q.checkNotes[i]}</p>
            </li>
          ))}
        </ol>
        <div className="mt-16 flex flex-wrap gap-3">
          <a href={href(locale, "/contact?type=sample")} className="btn btn-primary">
            {t.nav.requestSamples}
          </a>
          <a href={href(locale, "/export")} className="btn btn-outline text-forest">
            {t.nav.export}
          </a>
        </div>
      </section>
    </>
  );
}
