import type { Metadata } from "next";
import { Img } from "@/components/site/img";
import Link from "next/link";
import { Arrow } from "@/components/site/icons";
import { PhotoHero, SectionHead } from "@/components/site/parts";
import { getDictionary, LOCALE_META, LOCALES, resolveLocale } from "@/lib/i18n";
import { href } from "@eset/shared/i18n/paths";
import { getMedia } from "@/lib/content/media";

export async function generateMetadata({ params }: PageProps<"/[lang]/export">): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const t = await getDictionary(locale);
  return {
    title: t.export.title,
    description: t.export.intro,
    alternates: {
      canonical: href(locale, "/export"),
      languages: Object.fromEntries(LOCALES.map((l) => [LOCALE_META[l].htmlLang, href(l, "/export")])),
    },
  };
}

export default async function ExportPage({ params }: PageProps<"/[lang]/export">) {
  const locale = await resolveLocale(params);
  const [t, m] = await Promise.all([getDictionary(locale), getMedia()]);
  const e = t.export;

  return (
    <>
      <PhotoHero label={t.nav.export} title={e.title} body={e.intro} image={m["export.hero"]} />

      {/* Key figures: the four numbers a buyer asks about first */}
      <section className="bg-forest-950 text-paper">
        <dl className="wrap grid grid-cols-2 md:grid-cols-4">
          {e.figures.map((f, i) => (
            <div
              key={f.label}
              className={`reveal py-10 md:py-14 ${i % 2 ? "ps-6 md:ps-8" : ""} ${i > 0 ? "md:border-s md:border-white/12 md:ps-8" : ""} ${i < 2 ? "border-b border-white/12 md:border-b-0" : ""}`}
            >
              <dt className="sr-only">{f.label}</dt>
              <dd>
                <span className="num block font-display text-[3rem] leading-none md:text-[4.25rem]">{f.value}</span>
                <span className="mt-4 block max-w-[16rem] text-sm leading-relaxed text-forest-300">{f.label}</span>
              </dd>
            </div>
          ))}
        </dl>
      </section>

      {/* Route */}
      <section className="wrap pt-14 md:pt-20">
        <div className="section-rule reveal">
          <p className="eyebrow">{e.routeTitle}</p>
        </div>
        <div className="reveal relative mt-14 md:mt-16">
          <div className="absolute inset-x-[1.25rem] top-[0.6rem] h-px bg-line md:inset-x-[16%]">
          </div>
          <ol className="relative grid grid-cols-3 text-center">
            {[
              [e.routeFrom, e.routeFromNote],
              [e.routeVia, e.routeViaNote],
              [e.routeTo, e.routeToNote],
            ].map(([place, note], i) => (
              <li key={place} className="flex flex-col items-center px-2">
                <span className={`size-5 rounded-full border-2 ${i === 2 ? "border-sun bg-sun" : "border-forest bg-paper"}`} />
                <p className="mt-5 font-display text-2xl md:text-4xl">{place}</p>
                <p className="mt-2 max-w-[14rem] text-sm text-ink-mute">{note}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Steps, each with a photo */}
      <section className="wrap py-14 md:py-20">
        <SectionHead label={t.nav.export} title={e.stepsTitle} />
        <ol className="snap-row -mx-[var(--gutter)] mt-10 flex gap-5 overflow-x-auto px-[var(--gutter)] pb-2 md:mx-0 md:mt-12 md:grid md:grid-cols-3 md:gap-x-8 md:gap-y-12 md:overflow-visible md:px-0">
          {e.steps.map((st, i) => (
            <li key={st.title} className="reveal w-[78vw] shrink-0 sm:w-[46vw] md:w-auto">
              {/* Photo slots "How we export → Step n"; a step without one starts at its number. */}
              {m[`export.step${i + 1}`] && (
                <div className="photo mb-6 aspect-[4/3]">
                  <Img src={m[`export.step${i + 1}`]} fill sizes="(min-width: 768px) 30vw, 78vw" className="object-cover" />
                </div>
              )}
              <div className="flex items-baseline gap-4 border-t border-line pt-5">
                <span className="num font-display text-2xl text-sun italic">{String(i + 1).padStart(2, "0")}</span>
                <h3 className="font-display text-[1.6rem] leading-tight">{st.title}</h3>
              </div>
              <p className="mt-3 max-w-sm leading-relaxed text-ink-soft">{st.body}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Terms as figures */}
      <section className="bg-mist py-14 md:py-20">
        <div className="wrap">
          <SectionHead label={t.nav.export} title={e.termsTitle} />
          <dl className="mt-10 grid gap-px bg-line sm:grid-cols-2 lg:grid-cols-3 md:mt-12">
            {e.terms.map((term, i) => (
              <div key={term.label} className="reveal bg-mist p-6 md:p-8">
                <dt className="eyebrow">{term.label}</dt>
                <dd>
                  <span className="num mt-5 block font-display text-[2.6rem] leading-none text-forest md:text-[3.2rem]">{e.termBig[i]}</span>
                  <span className="mt-4 block leading-relaxed text-ink-soft">{term.value}</span>
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* Documents: a ruled ledger, numbered down two columns */}
      <section className="wrap py-14 md:py-20">
        <SectionHead label={t.nav.export} title={e.docsTitle} />
        <div className="mt-10 grid gap-x-12 sm:grid-cols-2 md:mt-12 lg:gap-x-20">
          {[e.docs.slice(0, Math.ceil(e.docs.length / 2)), e.docs.slice(Math.ceil(e.docs.length / 2))].map((col, c) => (
            <ol key={c} className={`border-line sm:border-t ${c === 0 ? "border-t" : ""}`} data-stagger>
              {col.map((d, i) => (
                <li key={d} className="flex items-baseline gap-5 border-b border-line py-5 md:py-6">
                  <span className="num w-7 shrink-0 font-display text-lg text-sun italic">
                    {String(c * Math.ceil(e.docs.length / 2) + i + 1).padStart(2, "0")}
                  </span>
                  <span className="font-display text-[1.35rem] leading-snug md:text-[1.55rem]">{d}</span>
                </li>
              ))}
            </ol>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section className="border-t border-line">
        <div className="wrap grid gap-12 py-16 md:grid-cols-12 md:gap-8 md:py-24">
          <h2 className="reveal font-display text-display-md text-balance md:col-span-4">{e.faqTitle}</h2>
          <div className="md:col-span-7 md:col-start-6">
            {e.faq.map((f) => (
              <details key={f.q} className="faq group border-t border-line last:border-b">
                <summary className="flex cursor-pointer items-center justify-between gap-6 py-6 font-display text-[1.5rem] leading-snug">
                  {f.q}
                  <span aria-hidden className="relative size-4 shrink-0">
                    <span className="absolute inset-x-0 top-1/2 h-px bg-current" />
                    <span className="absolute inset-y-0 start-1/2 w-px bg-current transition-transform duration-300 group-open:rotate-90 group-open:opacity-0" />
                  </span>
                </summary>
                <p className="max-w-2xl pb-7 leading-relaxed text-ink-soft">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="relative isolate overflow-hidden bg-forest-950 text-paper">
        <Img src={m["export.cta"]} fill quality={50} sizes="100vw" className="-z-10 object-cover opacity-30" />
        <div className="wrap py-20 md:py-24">
          <div className="reveal max-w-3xl">
            <h2 className="font-display text-display-lg text-balance">{e.steps[0].title}</h2>
            <p className="mt-8 max-w-xl text-lead text-paper/80">{e.steps[0].body}</p>
            <div className="mt-10 flex flex-wrap gap-3">
              <Link href={href(locale, "/contact?type=quote")} className="btn btn-light">
                {t.contact.kinds.quote} <Arrow />
              </Link>
              <Link href={href(locale, "/coffees")} className="btn btn-outline text-paper">
                {t.nav.coffees}
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
