import type { Metadata } from "next";
import Link from "next/link";
import { Img } from "@/components/site/img";
import { Altitude, PhotoHero, Rich, SectionHead, TextLink } from "@/components/site/parts";
import { getCoffees } from "@/lib/data/site";
import { fmt, getDictionary, LOCALE_META, LOCALES, resolveLocale, tr } from "@/lib/i18n";
import { href } from "@eset/shared/i18n/paths";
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

/** Fifty marks for 0–100 defects (two per mark); the grade's range is inked in. */
function DefectScale({ from, to, specialty }: { from: number; to: number; specialty: boolean }) {
  return (
    <svg viewBox="0 0 200 18" preserveAspectRatio="none" className="block h-[18px] w-full max-w-[34rem]" aria-hidden>
      {Array.from({ length: 50 }, (_, k) => {
        const lo = k * 2;
        const on = lo + 1 >= from && lo <= to;
        return (
          <rect
            key={k}
            x={k * 4}
            y={on ? 0 : 6}
            width="1.6"
            height={on ? 18 : 12}
            className={on ? (specialty ? "fill-forest" : "fill-sun-ink") : "fill-ink/20"}
          />
        );
      })}
    </svg>
  );
}

export default async function QualityPage({ params }: PageProps<"/[lang]/quality">) {
  const locale = await resolveLocale(params);
  const [t, coffees, m] = await Promise.all([getDictionary(locale), getCoffees(), getMedia()]);
  const q = t.quality;
  const lotsByGrade = new Map<string, number>();
  for (const c of coffees) if (c.status !== "sold_out") lotsByGrade.set(c.grade, (lotsByGrade.get(c.grade) ?? 0) + 1);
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

      {/* Grades as a spec sheet: a ladder from G1 to G5, defects drawn as marks on one 0–100 scale */}
      <section className="bg-mist py-14 md:py-20">
        <div className="wrap">
          <SectionHead label={t.common.grade} title={q.gradingTitle} body={q.gradingBody} />
          <div className="reveal mt-10 md:mt-14">
            <table className="ladder w-full border-collapse text-[0.95rem]">
              <caption className="sr-only">{q.gradingTitle}</caption>
              <thead>
                <tr className="border-b border-ink/70 text-start text-[0.68rem] font-semibold tracking-[0.12em] text-ink-mute uppercase">
                  <th scope="col" className="w-[5.5rem] py-3 text-start md:w-[7rem]">
                    {t.common.grade}
                  </th>
                  <th scope="col" className="py-3 text-start">
                    {q.scaleLabel}
                  </th>
                  <th scope="col" className="hidden py-3 text-start md:table-cell">
                    {t.common.cupScore}
                  </th>
                  <th scope="col" className="hidden py-3 text-start lg:table-cell">
                    {q.colUse}
                  </th>
                  <th scope="col" className="hidden py-3 text-end md:table-cell">
                    {q.colOffer}
                  </th>
                </tr>
              </thead>
              {[
                { name: q.specialty, rows: q.grades.slice(0, 2), from: 0 },
                { name: q.commercial, rows: q.grades.slice(2), from: 2 },
              ].map((group) => (
                <tbody key={group.name} data-stagger>
                  <tr>
                    <th scope="rowgroup" colSpan={5} className="pt-8 pb-3 text-start">
                      <span className="flex items-center gap-4">
                        <span className="font-display text-xl italic">{fmt(q.gradeGroup, { a: group.name })}</span>
                        <span aria-hidden className="h-px flex-1 bg-line" />
                      </span>
                    </th>
                  </tr>
                  {group.rows.map((g, k) => {
                    const i = group.from + k;
                    const from = i === 0 ? 0 : GRADE_MAX[i - 1] + 1;
                    const to = GRADE_MAX[i];
                    const lots = lotsByGrade.get(g.grade) ?? 0;
                    const offer = lots ? (
                      <Link href={href(locale, "/coffees")} className="link font-semibold text-forest">
                        {fmt(q.offerLots, { n: lots })}
                      </Link>
                    ) : (
                      <span className="text-ink-mute">{q.offerRequest}</span>
                    );
                    return (
                      <tr key={g.grade} className="ladder-row border-t border-line align-top">
                        <th scope="row" className="py-5 text-start align-top">
                          <span className="num block font-display text-[2.4rem] leading-none font-normal md:text-[3.2rem]">{g.grade}</span>
                        </th>
                        <td className="py-5 pe-4 md:pe-10">
                          <DefectScale from={from} to={to} specialty={i < 2} />
                          <p className="num mt-2 text-[0.8rem] text-ink-soft">
                            <span className="font-semibold text-ink">
                              {from}–{to}
                            </span>{" "}
                            · {g.body.replace(/^[^.。።]*[.。።]\s*/, "")}
                          </p>
                          {/* Phones: the columns that don't fit, as lines. */}
                          <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-[0.85rem] md:hidden">
                            <dt className="text-ink-mute">{t.common.cupScore}</dt>
                            <dd className="num">{g.cup}</dd>
                            <dt className="text-ink-mute">{q.colUse}</dt>
                            <dd>{g.use}</dd>
                            <dt className="text-ink-mute">{q.colOffer}</dt>
                            <dd>{offer}</dd>
                          </dl>
                        </td>
                        <td className="num hidden py-5 pe-6 font-display text-2xl whitespace-nowrap md:table-cell">{g.cup}</td>
                        <td className="hidden max-w-[18rem] py-5 pe-6 leading-relaxed text-ink-soft lg:table-cell">{g.use}</td>
                        <td className="hidden py-5 text-end whitespace-nowrap md:table-cell">{offer}</td>
                      </tr>
                    );
                  })}
                </tbody>
              ))}
            </table>
            <p className="mt-6 text-xs text-ink-mute">{q.scaleNote}</p>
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
