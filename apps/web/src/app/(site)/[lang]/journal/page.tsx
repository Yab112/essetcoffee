import type { Metadata } from "next";
import { Img } from "@/components/site/img";
import Link from "next/link";
import { Arrow } from "@/components/site/icons";
import { JournalRow, postEyebrow } from "@/components/site/journal-row";
import { PageIntro, Rich } from "@/components/site/parts";
import { getPosts } from "@/lib/data/site";
import { getDictionary, LOCALE_META, LOCALES, resolveLocale, tr } from "@/lib/i18n";
import { href } from "@eset/shared/i18n/paths";

export async function generateMetadata({ params }: PageProps<"/[lang]/journal">): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const t = await getDictionary(locale);
  return {
    title: t.journal.title,
    description: t.journal.intro,
    alternates: {
      canonical: href(locale, "/journal"),
      languages: Object.fromEntries(LOCALES.map((l) => [LOCALE_META[l].htmlLang, href(l, "/journal")])),
    },
  };
}

export default async function JournalPage({ params }: PageProps<"/[lang]/journal">) {
  const locale = await resolveLocale(params);
  const [t, posts] = await Promise.all([getDictionary(locale), getPosts()]);
  const [first, ...rest] = posts;

  return (
    <>
      <PageIntro label={t.nav.journal} title={t.journal.title} body={t.journal.intro} />

      <section className="wrap pb-16 md:pb-24">
        {!first ? (
          <p className="border-t border-line pt-8 text-ink-soft">{t.journal.empty}</p>
        ) : (
          <>
            <article className="group relative grid items-end gap-10 border-t border-line pt-10 md:grid-cols-12 md:gap-8 md:pt-14">
              <div className="reveal-img photo photo-zoom aspect-[4/3] md:col-span-8 md:aspect-[16/10]">
                {first.cover && (
                  <Img src={first.cover} fill priority sizes="(min-width: 768px) 66vw, 100vw" className="object-cover" />
                )}
              </div>
              <div className="reveal md:col-span-4">
                <p className="eyebrow">{postEyebrow(first, t)}</p>
                <h2 className="mt-4 font-display text-display-md text-balance">
                  <Link href={href(locale, `/journal/${first.slug}`)} className="after:absolute after:inset-0">
                    {tr(first.title, locale)}
                  </Link>
                </h2>
                <p className="mt-6 leading-relaxed text-ink-soft">{tr(first.excerpt, locale)}</p>
                <p className="mt-8 text-[0.95rem] font-semibold">
                  <span className="link-static">{t.common.readMore}</span>
                </p>
              </div>
            </article>

            {rest.length > 0 && (
              <ol className="mt-14 border-t border-line md:mt-20" data-stagger>
                {rest.map((p) => (
                  <JournalRow key={p.id} post={p} locale={locale} t={t} />
                ))}
              </ol>
            )}
          </>
        )}
      </section>

      {/* Meet us: the reason most posts exist, and a natural close to the page */}
      <section className="bg-forest text-paper">
        <div className="wrap grid gap-8 py-14 md:grid-cols-12 md:items-end md:gap-8 md:py-20">
          <h2 className="reveal font-display text-display-md text-balance md:col-span-6">
            <Rich text={t.journal.meetTitle} />
          </h2>
          <div className="reveal md:col-span-5 md:col-start-8">
            <p className="text-lead text-paper/80">{t.journal.meetBody}</p>
            <Link href={href(locale, "/meeting")} className="btn btn-light mt-8">
              {t.journal.meetCta} <Arrow />
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
