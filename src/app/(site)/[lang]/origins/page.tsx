import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Altitude, PageIntro, TextLink } from "@/components/site/parts";
import { getOrigins } from "@/lib/data/site";
import { getDictionary, LOCALE_META, LOCALES, resolveLocale, splitNotes, tr } from "@/lib/i18n";
import { href } from "@/lib/i18n/paths";
import { cn } from "@/lib/utils";

export async function generateMetadata({ params }: PageProps<"/[lang]/origins">): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const t = await getDictionary(locale);
  return {
    title: t.origins.title,
    description: t.origins.intro,
    alternates: {
      canonical: href(locale, "/origins"),
      languages: Object.fromEntries(LOCALES.map((l) => [LOCALE_META[l].htmlLang, href(l, "/origins")])),
    },
  };
}

/** "Oct – Jan" from [10, 11, 12, 1]. */
function harvestWindow(months: number[], names: string[]) {
  if (!months.length) return "—";
  const first = names[months[0] - 1];
  const last = names[months[months.length - 1] - 1];
  return first === last ? first : `${first} – ${last}`;
}

export default async function OriginsPage({ params }: PageProps<"/[lang]/origins">) {
  const locale = await resolveLocale(params);
  const [t, origins] = await Promise.all([getDictionary(locale), getOrigins()]);

  return (
    <>
      <PageIntro label={t.nav.origins} title={t.origins.title} body={t.origins.intro} />

      <section className="wrap pb-24 md:pb-36">
        <ol className="space-y-24 md:space-y-36">
          {origins.map((o, i) => {
            const flip = i % 2 === 1;
            const url = href(locale, `/origins/${o.slug}`);
            const profile = splitNotes(o.profile, locale);
            return (
              <li key={o.id} className="grid items-center gap-10 md:grid-cols-12 md:gap-8">
                <Link
                  href={url}
                  tabIndex={-1}
                  aria-hidden
                  className={cn(
                    "group reveal-img photo photo-zoom aspect-[4/3] md:col-span-7",
                    flip && "md:order-2 md:col-start-6",
                  )}
                >
                  {o.image && (
                    <Image src={o.image} alt="" fill sizes="(min-width: 768px) 58vw, 100vw" className="object-cover" />
                  )}
                </Link>
                <div className={cn("reveal md:col-span-4", flip ? "md:order-1 md:col-start-1" : "md:col-start-9")}>
                  <p className="num eyebrow">{String(i + 1).padStart(2, "0")}</p>
                  <h2 className="mt-4 font-display text-display-md">
                    <Link href={url}>{tr(o.name, locale)}</Link>
                  </h2>
                  <p className="mt-6 leading-relaxed text-ink-soft">{tr(o.summary, locale)}</p>
                  <dl className="mt-8 divide-y divide-line border-y border-line text-sm">
                    <div className="flex justify-between gap-6 py-3">
                      <dt className="text-ink-mute">{t.common.altitude}</dt>
                      <dd>
                        <Altitude min={o.altitudeMin} max={o.altitudeMax} unit={t.common.masl} />
                      </dd>
                    </div>
                    <div className="flex justify-between gap-6 py-3">
                      <dt className="text-ink-mute">{t.origins.harvestWindow}</dt>
                      <dd>{harvestWindow(o.harvestMonths, t.months)}</dd>
                    </div>
                    {profile.length > 0 && (
                      <div className="flex justify-between gap-6 py-3">
                        <dt className="shrink-0 text-ink-mute">{t.origins.profile}</dt>
                        <dd className="text-end">{profile.join(" · ")}</dd>
                      </div>
                    )}
                  </dl>
                  <TextLink to={url} className="mt-8">
                    {t.common.learnMore}
                  </TextLink>
                </div>
              </li>
            );
          })}
        </ol>
      </section>
    </>
  );
}
