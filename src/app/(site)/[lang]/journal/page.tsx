import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { PageIntro } from "@/components/site/parts";
import { getPosts } from "@/lib/data/site";
import type { Post } from "@/lib/db/content-entities";
import { getDictionary, LOCALE_META, LOCALES, resolveLocale, tr, type Dictionary } from "@/lib/i18n";
import { href } from "@/lib/i18n/paths";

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

function postEyebrow(p: Post, t: Dictionary) {
  return [t.journal.kinds[p.kind], p.location, p.eventDate?.slice(0, 4)].filter(Boolean).join(" · ");
}

export default async function JournalPage({ params }: PageProps<"/[lang]/journal">) {
  const locale = await resolveLocale(params);
  const [t, posts] = await Promise.all([getDictionary(locale), getPosts()]);
  const [first, ...rest] = posts;

  return (
    <>
      <PageIntro label={t.nav.journal} title={t.journal.title} body={t.journal.intro} />

      <section className="wrap pb-24 md:pb-36">
        {!first ? (
          <p className="border-t border-line pt-8 text-ink-soft">{t.journal.empty}</p>
        ) : (
          <>
            <article className="group relative grid items-end gap-10 border-t border-line pt-10 md:grid-cols-12 md:gap-8 md:pt-14">
              <div className="reveal-img photo photo-zoom aspect-[4/3] md:col-span-8 md:aspect-[16/10]">
                {first.cover && (
                  <Image src={first.cover} alt="" fill priority sizes="(min-width: 768px) 66vw, 100vw" className="object-cover" />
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
              <ul className="mt-24 grid gap-x-8 gap-y-16 border-t border-line pt-14 sm:grid-cols-2 lg:grid-cols-3 md:mt-32">
                {rest.map((p) => (
                  <li key={p.id} className="reveal group relative">
                    <div className="photo photo-zoom aspect-[4/3]">
                      {p.cover && (
                        <Image src={p.cover} alt="" fill sizes="(min-width: 1024px) 30vw, (min-width: 640px) 45vw, 100vw" className="object-cover" />
                      )}
                    </div>
                    <p className="eyebrow mt-6">{postEyebrow(p, t)}</p>
                    <h3 className="mt-3 font-display text-[1.9rem] leading-tight">
                      <Link href={href(locale, `/journal/${p.slug}`)} className="after:absolute after:inset-0">
                        {tr(p.title, locale)}
                      </Link>
                    </h3>
                    <p className="mt-3 leading-relaxed text-ink-soft">{tr(p.excerpt, locale)}</p>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </section>
    </>
  );
}
