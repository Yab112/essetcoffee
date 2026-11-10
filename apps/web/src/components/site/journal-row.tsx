import Link from "next/link";
import type { Post } from "@eset/shared/types/content";
import { tr, type Dictionary } from "@/lib/i18n";
import type { Locale } from "@eset/shared/i18n/config";
import { href } from "@eset/shared/i18n/paths";
import { Arrow } from "./icons";
import { Img } from "./img";

/** "Exhibition · Dubai, UAE · 2023" */
export function postEyebrow(p: Post, t: Dictionary) {
  return [t.journal.kinds[p.kind], p.location, p.eventDate?.slice(0, 4)].filter(Boolean).join(" · ");
}

/**
 * A journal post as one ruled editorial row: the year in a narrow column,
 * title and excerpt, and a small photo at the end (left out when the post has none).
 */
export function JournalRow({ post, locale, t }: { post: Post; locale: Locale; t: Dictionary }) {
  const year = post.eventDate?.slice(0, 4);
  const meta = [t.journal.kinds[post.kind], post.location].filter(Boolean).join(" · ");
  return (
    <li className="group relative grid gap-4 border-b border-line py-8 md:grid-cols-12 md:gap-8 md:items-center md:py-10">
      <p className="num font-display text-3xl text-sun italic md:col-span-2 md:text-4xl">{year}</p>
      <div className={post.cover ? "md:col-span-6" : "md:col-span-8"}>
        {meta && <p className="eyebrow">{meta}</p>}
        <h3 className="mt-3 font-display text-[1.75rem] leading-tight text-balance md:text-[2.1rem]">
          <Link href={href(locale, `/journal/${post.slug}`)} className="after:absolute after:inset-0 group-hover:underline">
            {tr(post.title, locale)}
          </Link>
        </h3>
        {tr(post.excerpt, locale) && <p className="mt-3 max-w-xl leading-relaxed text-ink-soft">{tr(post.excerpt, locale)}</p>}
        <span className="mt-5 inline-flex items-center gap-2 text-[0.95rem] font-semibold">
          <span className="link-static">{t.journal.read}</span> <Arrow />
        </span>
      </div>
      {post.cover && (
        <div className="photo photo-zoom order-first mb-2 aspect-[16/10] md:order-none md:mb-0 md:aspect-[4/3] md:col-span-3 md:col-start-10">
          <Img src={post.cover} fill sizes="(min-width: 768px) 22vw, 100vw" className="object-cover" />
        </div>
      )}
    </li>
  );
}
