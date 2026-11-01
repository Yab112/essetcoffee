import type { Metadata } from "next";
import Image from "next/image";
import { PageIntro, SectionHead, TextLink } from "@/components/site/parts";
import { getDictionary, LOCALE_META, LOCALES, resolveLocale } from "@/lib/i18n";
import { href } from "@/lib/i18n/paths";
import { PHOTOS } from "@/lib/photos";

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

export default async function QualityPage({ params }: PageProps<"/[lang]/quality">) {
  const locale = await resolveLocale(params);
  const t = await getDictionary(locale);
  const q = t.quality;

  return (
    <>
      <PageIntro label={t.nav.quality} title={q.title} body={q.intro} />

      {/* Wide photo */}
      <section className="wrap">
        <div className="reveal-img photo aspect-[16/9] md:aspect-[21/9]">
          <Image src={PHOTOS.dryingBedsBlue} alt="" fill priority sizes="100vw" className="object-cover" />
        </div>
      </section>

      {/* Principles */}
      <section className="wrap py-24 md:py-36">
        <div className="grid gap-14 md:grid-cols-12 md:gap-8">
          <div className="md:col-span-7">
            <h2 className="reveal font-display text-display-md text-balance">{q.principlesTitle}</h2>
            <ol className="mt-14 grid gap-x-10 gap-y-12 sm:grid-cols-2">
              {q.principles.map((p, i) => (
                <li key={p.title} className="reveal border-t border-line pt-6">
                  <p className="num text-xs text-ink-mute">{String(i + 1).padStart(2, "0")}</p>
                  <h3 className="mt-3 font-display text-[1.75rem] leading-tight">{p.title}</h3>
                  <p className="mt-3 leading-relaxed text-ink-soft">{p.body}</p>
                </li>
              ))}
            </ol>
          </div>
          <div className="reveal-img photo aspect-[3/4] md:col-span-4 md:col-start-9 md:aspect-auto md:min-h-[36rem]">
            <Image src={PHOTOS.handCherries} alt="" fill sizes="(min-width: 768px) 33vw, 100vw" className="object-cover" />
          </div>
        </div>
      </section>

      {/* Grades */}
      <section className="bg-mist py-24 md:py-32">
        <div className="wrap">
          <SectionHead label={t.common.grade} title={q.gradingTitle} body={q.gradingBody} />
          <table className="reveal mt-14 w-full border-collapse md:mt-20">
            <tbody>
              {q.grades.map((g) => (
                <tr key={g.grade} className="border-t border-line last:border-b">
                  <th scope="row" className="num w-24 py-6 text-start align-baseline font-display text-[2.4rem] font-normal leading-none md:w-48 md:text-[3.2rem]">
                    {g.grade}
                  </th>
                  <td className="py-6 align-baseline text-[1.05rem] leading-relaxed text-ink-soft md:text-lead">{g.body}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Traceability */}
      <section className="bg-forest text-paper">
        <div className="wrap grid items-center gap-12 py-24 md:grid-cols-12 md:gap-8 md:py-32">
          <div className="reveal-img photo aspect-[4/5] bg-forest-900 md:col-span-5">
            <Image src={PHOTOS.aerialRidge} alt="" fill sizes="(min-width: 768px) 40vw, 100vw" className="object-cover" />
          </div>
          <div className="reveal md:col-span-6 md:col-start-7">
            <p className="eyebrow text-forest-300!">{t.common.origin}</p>
            <h2 className="mt-5 font-display text-display-md text-balance">{q.traceTitle}</h2>
            <p className="mt-8 max-w-xl text-lead text-forest-100/85">{q.traceBody}</p>
            <TextLink to={href(locale, "/origins")} className="mt-10 text-paper">
              {t.nav.origins}
            </TextLink>
          </div>
        </div>
      </section>

      {/* Checks */}
      <section className="wrap py-24 md:py-32">
        <div className="grid gap-12 md:grid-cols-12 md:gap-8">
          <h2 className="reveal font-display text-display-md text-balance md:col-span-5">{q.checksTitle}</h2>
          <ul className="md:col-span-6 md:col-start-7">
            {q.checks.map((c, i) => (
              <li key={c} className="reveal flex items-baseline gap-6 border-t border-line py-5 last:border-b">
                <span className="num w-6 text-xs text-ink-mute">{String(i + 1).padStart(2, "0")}</span>
                <span className="font-display text-[1.6rem] leading-tight">{c}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="mt-20 flex flex-wrap gap-3">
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
