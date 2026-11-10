import type { Metadata } from "next";
import { Img } from "@/components/site/img";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Arrow } from "@/components/site/icons";
import { JournalRow, postEyebrow } from "@/components/site/journal-row";
import { TextLink } from "@/components/site/parts";
import { getPost, getPosts } from "@/lib/data/site";
import { getDictionary, LOCALE_META, LOCALES, resolveLocale, tr } from "@/lib/i18n";
import { href } from "@eset/shared/i18n/paths";


// Every known slug is prerendered (generateStaticParams); a brand-new one
// renders on its first request, which is allowed to block. Without this the
// dev overlay flags the params read as a non-instant navigation.
export const instant = false;

export async function generateStaticParams() {
  const posts = await getPosts();
  return LOCALES.flatMap((lang) => posts.map((p) => ({ lang, slug: p.slug })));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/journal/[slug]">): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const { slug } = await params;
  const post = await getPost(slug);
  if (!post) return {};
  return {
    title: tr(post.title, locale),
    description: tr(post.excerpt, locale),
    alternates: {
      canonical: href(locale, `/journal/${slug}`),
      languages: Object.fromEntries(LOCALES.map((l) => [LOCALE_META[l].htmlLang, href(l, `/journal/${slug}`)])),
    },
    openGraph: { type: "article", images: post.cover ? [post.cover] : undefined },
  };
}

export default async function PostPage({ params }: PageProps<"/[lang]/journal/[slug]">) {
  const locale = await resolveLocale(params);
  const { slug } = await params;
  const [t, post, posts] = await Promise.all([getDictionary(locale), getPost(slug), getPosts()]);
  if (!post) notFound();
  const others = posts.filter((p) => p.id !== post.id).slice(0, 3);

  const body = tr(post.body, locale)
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <article className="pt-[calc(var(--header-h)+2.5rem)] pb-14 md:pt-[calc(var(--header-h)+4rem)] md:pb-20">
      <header className="wrap hero-in max-w-4xl text-center">
        <Link href={href(locale, "/journal")} className="eyebrow link">
          {t.journal.title}
        </Link>
        <p className="eyebrow mt-8">{postEyebrow(post, t)}</p>
        <h1 className="mt-5 font-display text-display-lg text-balance">{tr(post.title, locale)}</h1>
        {tr(post.excerpt, locale) && (
          <p className="mx-auto mt-8 max-w-2xl text-lead text-ink-soft">{tr(post.excerpt, locale)}</p>
        )}
      </header>

      {post.cover && (
        <div className="wrap mt-10 md:mt-14">
          <div className="reveal-img photo mx-auto aspect-[4/3] max-w-5xl md:aspect-[3/2]">
            <Img src={post.cover} fill priority sizes="(min-width: 1100px) 64rem, 100vw" className="object-cover object-[50%_35%]" />
          </div>
        </div>
      )}

      {body.length > 0 && (
        <div className="wrap mt-16 md:mt-24">
          <div className="prose-eset reveal mx-auto max-w-2xl">
            {body.map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </div>
        </div>
      )}

      {post.gallery.length > 0 && (
        <div className="wrap mt-16 md:mt-24">
          <ul className="mx-auto grid max-w-6xl gap-4 sm:grid-cols-2">
            {post.gallery.map((src, i) => (
              <li key={src} className={`reveal-img photo aspect-[4/3] ${i % 3 === 0 ? "sm:col-span-2 sm:aspect-[16/9]" : ""}`}>
                <Img src={src} fill sizes="(min-width: 640px) 50vw, 100vw" className="object-cover" />
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="wrap mt-14 md:mt-20">
        <div className="mx-auto flex max-w-2xl flex-wrap items-center justify-between gap-6 border-t border-line pt-8">
          <Link href={href(locale, "/journal")} className="group inline-flex items-center gap-2 text-[0.95rem] font-semibold">
            <Arrow className="size-4 -scale-x-100" />
            <span className="link-static">{t.journal.title}</span>
          </Link>
          <TextLink to={href(locale, "/meeting")}>{t.journal.meetCta}</TextLink>
        </div>
      </div>

      {others.length > 0 && (
        <section className="wrap mt-20 md:mt-28">
          <div className="section-rule">
            <p className="eyebrow">{t.journal.more}</p>
          </div>
          <ol className="mt-2" data-stagger>
            {others.map((p) => (
              <JournalRow key={p.id} post={p} locale={locale} t={t} />
            ))}
          </ol>
        </section>
      )}
    </article>
  );
}
