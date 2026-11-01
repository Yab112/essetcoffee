import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { TextLink } from "@/components/site/parts";
import { getPost, getPosts } from "@/lib/data/site";
import { getDictionary, LOCALE_META, LOCALES, resolveLocale, tr, type Dictionary } from "@/lib/i18n";
import { href } from "@/lib/i18n/paths";
import type { Post } from "@/lib/db/content-entities";


function postEyebrow(p: Post, t: Dictionary) {
  return [t.journal.kinds[p.kind], p.location, p.eventDate?.slice(0, 4)].filter(Boolean).join(" · ");
}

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
  const [t, post] = await Promise.all([getDictionary(locale), getPost(slug)]);
  if (!post) notFound();

  const body = tr(post.body, locale)
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <article className="pt-[calc(var(--header-h)+4rem)] pb-16 md:pt-[calc(var(--header-h)+6rem)] md:pb-24">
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
          <div className="reveal-img photo mx-auto aspect-[4/3] max-w-6xl md:aspect-[16/9]">
            <Image src={post.cover} alt="" fill priority sizes="(min-width: 1200px) 72rem, 100vw" className="object-cover object-[50%_30%]" />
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
                <Image src={src} alt="" fill sizes="(min-width: 640px) 50vw, 100vw" className="object-cover" />
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="wrap mt-14 md:mt-20">
        <div className="mx-auto flex max-w-2xl justify-between gap-6 border-t border-line pt-8">
          <TextLink to={href(locale, "/journal")}>{t.common.viewAll}</TextLink>
          <TextLink to={href(locale, "/contact")}>{t.nav.contact}</TextLink>
        </div>
      </div>
    </article>
  );
}
