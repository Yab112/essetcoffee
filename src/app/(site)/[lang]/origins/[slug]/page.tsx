import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Arrow } from "@/components/site/icons";
import { Altitude, CoffeeRow, TextLink } from "@/components/site/parts";
import { TrayBar } from "@/components/site/sample-tray";
import { getCoffees, getOrigin, getOrigins } from "@/lib/data/site";
import { fmt, getDictionary, LOCALE_META, LOCALES, resolveLocale, splitNotes, tr } from "@/lib/i18n";
import { href } from "@/lib/i18n/paths";


/** "Oct – Jan" from [10, 11, 12, 1]. */
function harvestWindow(months: number[], names: string[]) {
  if (!months.length) return "—";
  const first = names[months[0] - 1];
  const last = names[months[months.length - 1] - 1];
  return first === last ? first : `${first} – ${last}`;
}

export async function generateStaticParams() {
  const origins = await getOrigins();
  return LOCALES.flatMap((lang) => origins.map((o) => ({ lang, slug: o.slug })));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/origins/[slug]">): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const { slug } = await params;
  const origin = await getOrigin(slug);
  if (!origin) return {};
  return {
    title: tr(origin.name, locale),
    description: tr(origin.summary, locale),
    alternates: {
      canonical: href(locale, `/origins/${slug}`),
      languages: Object.fromEntries(LOCALES.map((l) => [LOCALE_META[l].htmlLang, href(l, `/origins/${slug}`)])),
    },
    openGraph: origin.image ? { images: [origin.image] } : undefined,
  };
}

export default async function OriginPage({ params }: PageProps<"/[lang]/origins/[slug]">) {
  const locale = await resolveLocale(params);
  const { slug } = await params;
  const [t, origin, coffees] = await Promise.all([getDictionary(locale), getOrigin(slug), getCoffees()]);
  if (!origin) notFound();

  const name = tr(origin.name, locale);
  const lots = coffees.filter((c) => c.originId === origin.id);
  const profile = splitNotes(origin.profile, locale);
  const story = tr(origin.story, locale)
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <>
      {/* ---------- Hero ---------- */}
      <section data-hero className="relative isolate flex min-h-[78svh] items-end overflow-hidden bg-forest-950 text-paper">
        {origin.image && (
          <div className="hero-photo absolute inset-0 -z-10">
            <Image src={origin.image} alt="" fill priority sizes="100vw" className="object-cover" />
            <div className="absolute inset-0 bg-[linear-gradient(180deg,rgb(7_29_23/0.55)_0%,rgb(7_29_23/0.1)_35%,rgb(7_29_23/0.85)_100%)]" />
          </div>
        )}
        <div className="wrap pt-[calc(var(--header-h)+3rem)] pb-12 md:pb-16">
          <div className="hero-in max-w-4xl">
            <Link href={href(locale, "/origins")} className="eyebrow link text-paper/75!">
              {t.nav.origins}
            </Link>
            <h1 className="mt-6 font-display text-display-xl text-balance">{name}</h1>
            <p className="mt-8 max-w-xl text-lead text-paper/85">{tr(origin.summary, locale)}</p>
          </div>
        </div>
      </section>

      {/* ---------- Key facts ---------- */}
      <section className="wrap">
        <dl className="grid border-b border-line md:grid-cols-3">
          <div className="reveal border-b border-line py-8 md:border-b-0 md:py-12">
            <dt className="eyebrow">{t.common.altitude}</dt>
            <dd className="mt-4 font-display text-[2.4rem] leading-none md:text-[3rem]">
              <Altitude min={origin.altitudeMin} max={origin.altitudeMax} unit={t.common.masl} />
            </dd>
          </div>
          <div className="reveal border-b border-line py-8 md:border-s md:border-b-0 md:py-12 md:ps-8">
            <dt className="eyebrow">{t.origins.harvestWindow}</dt>
            <dd className="mt-4 font-display text-[2.4rem] leading-none md:text-[3rem]">
              {harvestWindow(origin.harvestMonths, t.months)}
            </dd>
          </div>
          <div className="reveal py-8 md:border-s md:border-line md:py-12 md:ps-8">
            <dt className="eyebrow">{t.origins.profile}</dt>
            <dd className="mt-4 font-display text-[1.6rem] leading-snug md:text-[1.9rem]">
              {profile.length ? profile.join(" · ") : "—"}
            </dd>
          </div>
        </dl>
      </section>

      {/* ---------- Story ---------- */}
      {story.length > 0 && (
        <section className="wrap py-24 md:py-32">
          <div className="grid gap-10 md:grid-cols-12 md:gap-8">
            <p className="eyebrow reveal md:col-span-3">{t.coffees.aboutOrigin}</p>
            <div className="prose-eset reveal max-w-2xl md:col-span-7 md:col-start-5">
              {story.map((p, i) => (
                <p key={i}>{p}</p>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ---------- Coffees ---------- */}
      <section className="bg-mist py-24 md:py-32">
        <div className="wrap">
          <div className="reveal flex flex-wrap items-end justify-between gap-6">
            <h2 className="font-display text-display-md text-balance">{fmt(t.origins.coffeesFrom, { origin: name })}</h2>
            <TextLink to={href(locale, "/coffees")}>{t.coffees.title}</TextLink>
          </div>
          {lots.length > 0 ? (
            <ul className="mt-14 border-b border-line md:mt-20">
              {lots.map((c, i) => (
                <CoffeeRow key={c.id} coffee={c} locale={locale} t={t} index={i} />
              ))}
            </ul>
          ) : (
            <div className="reveal mt-14 border-t border-line pt-8 md:mt-20">
              <p className="max-w-xl leading-relaxed text-ink-soft">{t.origins.noCoffees}</p>
              <Link href={href(locale, "/contact?type=quote")} className="btn btn-primary mt-8">
                {t.nav.contact} <Arrow />
              </Link>
            </div>
          )}
        </div>
      </section>

      <TrayBar label={t.coffees.tray} cta={t.coffees.trayCta} clearLabel={t.coffees.trayClear} contactHref={href(locale, "/contact")} />
    </>
  );
}
