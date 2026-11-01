import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Arrow, Check } from "@/components/site/icons";
import { PageIntro, SectionHead } from "@/components/site/parts";
import { getDictionary, LOCALE_META, LOCALES, resolveLocale } from "@/lib/i18n";
import { href } from "@/lib/i18n/paths";
import { PHOTOS } from "@/lib/photos";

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
  const t = await getDictionary(locale);
  const e = t.export;

  return (
    <>
      <PageIntro label={t.nav.export} title={e.title} body={e.intro} />

      {/* Steps */}
      <section className="wrap pb-24 md:pb-32">
        <h2 className="reveal eyebrow">{e.stepsTitle}</h2>
        <ol className="mt-10 grid md:grid-cols-3 md:gap-x-8">
          {e.steps.map((s, i) => (
            <li
              key={s.title}
              className="reveal relative grid grid-cols-[3rem_1fr] gap-x-4 border-s border-line ps-6 pb-12 md:block md:border-s-0 md:border-t md:ps-0 md:pt-8 md:pb-16"
            >
              <span className="absolute -start-[5px] top-1 size-[9px] rounded-full bg-forest md:start-0 md:-top-[5px]" />
              <p className="num font-display text-[2.6rem] leading-none text-forest">{String(i + 1).padStart(2, "0")}</p>
              <div>
                <h3 className="font-display text-[1.75rem] leading-tight md:mt-6">{s.title}</h3>
                <p className="mt-3 max-w-sm leading-relaxed text-ink-soft">{s.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* Terms */}
      <section className="bg-mist py-24 md:py-32">
        <div className="wrap grid gap-12 md:grid-cols-12 md:gap-8">
          <div className="md:col-span-4">
            <h2 className="reveal font-display text-display-md text-balance">{e.termsTitle}</h2>
            <div className="reveal-img photo mt-10 hidden aspect-[4/5] md:block">
              <Image src={PHOTOS.farmerBag} alt="" fill sizes="30vw" className="object-cover" />
            </div>
          </div>
          <dl className="md:col-span-7 md:col-start-6">
            {e.terms.map((term) => (
              <div key={term.label} className="reveal grid gap-2 border-t border-line py-6 last:border-b sm:grid-cols-[12rem_1fr] sm:gap-8">
                <dt className="eyebrow pt-1">{term.label}</dt>
                <dd className="text-[1.1rem] leading-relaxed">{term.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* Documents */}
      <section className="wrap py-24 md:py-32">
        <SectionHead label={t.common.lot} title={e.docsTitle} />
        <ul className="mt-14 grid gap-x-8 sm:grid-cols-2 md:mt-20">
          {e.docs.map((d) => (
            <li key={d} className="reveal flex items-center gap-4 border-t border-line py-5 text-[1.05rem]">
              <Check className="size-4 shrink-0 text-forest" />
              {d}
            </li>
          ))}
        </ul>
      </section>

      {/* FAQ */}
      <section className="border-t border-line">
        <div className="wrap grid gap-12 py-24 md:grid-cols-12 md:gap-8 md:py-32">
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
        <Image src={PHOTOS.aerialValley} alt="" fill sizes="100vw" className="-z-10 object-cover opacity-30" />
        <div className="wrap py-28 md:py-36">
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
