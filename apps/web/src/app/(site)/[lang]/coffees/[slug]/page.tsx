import type { Metadata } from "next";
import { Img } from "@/components/site/img";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Arrow } from "@/components/site/icons";
import { Altitude, CoffeeTable, StatusDot, TextLink } from "@/components/site/parts";
import { TrayBar, TrayToggle } from "@/components/site/sample-tray";
import { getSiteName } from "@/lib/content/site-name";
import { getCoffee, getCoffees } from "@/lib/data/site";
import { fmt, getDictionary, LOCALES, resolveLocale, splitNotes, tr } from "@/lib/i18n";
import { localeAlternates } from "@/lib/i18n/metadata";
import { href, SITE_URL } from "@eset/shared/i18n/paths";

// Every known slug is prerendered (generateStaticParams); a brand-new one
// renders on its first request, which is allowed to block. Without this the
// dev overlay flags the params read as a non-instant navigation.
export const instant = false;

export async function generateStaticParams() {
  const coffees = await getCoffees();
  return LOCALES.flatMap((lang) => coffees.map((c) => ({ lang, slug: c.slug })));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/coffees/[slug]">): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const { slug } = await params;
  const coffee = await getCoffee(slug);
  if (!coffee) return {};
  const t = await getDictionary(locale);
  const name = tr(coffee.name, locale);
  return {
    title: `${name} · ${coffee.lotCode}`,
    description: `${t.process[coffee.process]} ${coffee.grade} — ${splitNotes(coffee.notes, locale).join(", ")}. ${tr(coffee.description, locale)}`.slice(0, 300),
    alternates: localeAlternates(locale, `/coffees/${slug}`),
    openGraph: coffee.images[0] ? { images: [{ url: coffee.images[0] }] } : undefined,
  };
}

export default async function CoffeePage({ params }: PageProps<"/[lang]/coffees/[slug]">) {
  const locale = await resolveLocale(params);
  const { slug } = await params;
  const [t, coffee, all, siteName] = await Promise.all([getDictionary(locale), getCoffee(slug), getCoffees(), getSiteName(locale)]);
  if (!coffee) notFound();

  const name = tr(coffee.name, locale);
  const notes = splitNotes(coffee.notes, locale);
  const origin = coffee.origin;
  const originName = origin ? tr(origin.name, locale) : null;
  const related = all.filter((c) => c.id !== coffee.id && c.originId && c.originId === coffee.originId).slice(0, 3);
  const [first, ...rest] = coffee.images;
  // A lot without photos borrows its region's photo; with neither, the details take the full width.
  const hero = first ?? origin?.image ?? null;

  // Rows without a value are left out rather than shown as "—".
  const hasAltitude = !!(coffee.altitudeMin || coffee.altitudeMax);
  const specs = (
    [
      [t.common.origin, originName],
      [t.common.locality, coffee.locality],
      [t.common.process, t.process[coffee.process]],
      [t.common.grade, `${coffee.grade} · ${t.tier[coffee.tier]}`],
      [t.common.altitude, hasAltitude ? <Altitude key="a" min={coffee.altitudeMin} max={coffee.altitudeMax} unit={t.common.masl} /> : null],
      [t.common.varieties, coffee.varieties],
      [t.common.cropYear, coffee.cropYear],
      [t.common.bagSize, coffee.bagSize],
      [t.common.bags, coffee.bagsAvailable != null ? coffee.bagsAvailable.toLocaleString("en-US") : t.common.onRequest],
      [t.common.cupScore, coffee.cupScore != null ? coffee.cupScore.toFixed(2) : t.common.onRequest],
      [t.common.certifications, coffee.certifications.length ? coffee.certifications.join(", ") : null],
    ] as [string, React.ReactNode][]
  ).filter(([, v]) => v != null && !(typeof v === "string" && !v.trim()));

  // Extra photos fill the width under the main one: one wide, two or three side by side.
  const extra = rest.slice(0, 3);
  const extraGrid = ["", "grid-cols-1", "grid-cols-2", "grid-cols-3"][extra.length];
  const extraAspect = ["", "aspect-[2/1]", "aspect-[4/3]", "aspect-square"][extra.length];

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name,
    sku: coffee.lotCode,
    description: tr(coffee.description, locale),
    image: coffee.images,
    brand: { "@type": "Brand", name: siteName },
    countryOfOrigin: "ET",
    url: `${SITE_URL}${href(locale, `/coffees/${coffee.slug}`)}`,
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <article className="wrap pt-[calc(var(--header-h)+2.5rem)] pb-14 md:pt-[calc(var(--header-h)+3rem)] md:pb-20">
        <nav className="text-sm text-ink-mute" aria-label="Breadcrumb">
          <Link href={href(locale, "/coffees")} className="link">
            {t.coffees.title}
          </Link>
          {origin && (
            <>
              <span className="mx-2">/</span>
              <Link href={href(locale, `/origins/${origin.slug}`)} className="link">
                {originName}
              </Link>
            </>
          )}
        </nav>

        <div className="mt-10 grid gap-12 lg:grid-cols-12 lg:items-start lg:gap-8">
          {/* The gallery is the shorter column, so it is the one that stays in view. */}
          {hero && (
            <div className="lg:sticky lg:top-[calc(var(--header-h)+2rem)] lg:col-span-7">
              <div className="photo aspect-[4/3] lg:aspect-[5/4]">
                <Img src={hero} alt={name} fill priority sizes="(min-width: 1024px) 58vw, 100vw" className="object-cover" />
              </div>
              {extra.length > 0 && (
                <div className={`mt-3 grid gap-3 ${extraGrid}`}>
                  {extra.map((src) => (
                    <div key={src} className={`photo ${extraAspect}`}>
                      <Img src={src} alt={name} fill sizes={extra.length === 1 ? "(min-width: 1024px) 58vw, 100vw" : "(min-width: 1024px) 20vw, 33vw"} className="object-cover" />
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className={hero ? "lg:col-span-4 lg:col-start-9" : "lg:col-span-6"}>
            <div className="hero-in">
              <p className="num text-xs font-semibold tracking-[0.16em] text-ink-mute uppercase">{coffee.lotCode}</p>
              <h1 className="mt-3 font-display text-display-md text-balance">{name}</h1>
              <div className="mt-5">
                <StatusDot status={coffee.status} label={t.status[coffee.status]} />
              </div>
              {notes.length > 0 && (
                <div className="mt-8">
                  <p className="eyebrow">{t.common.notes}</p>
                  <p className="mt-3 font-display text-[1.65rem] leading-snug">{notes.join(" · ")}</p>
                </div>
              )}
              {tr(coffee.description, locale) && <p className="mt-6 leading-relaxed text-ink-soft">{tr(coffee.description, locale)}</p>}

              <div className="mt-8 flex flex-wrap gap-3">
                {coffee.status !== "sold_out" && (
                  <TrayToggle code={coffee.lotCode} addLabel={t.coffees.addSample} addedLabel={t.coffees.added} variant="button" />
                )}
                <Link href={`${href(locale, "/contact")}?type=quote&lot=${encodeURIComponent(coffee.lotCode)}`} className="btn btn-outline">
                  {t.contact.kinds.quote} <Arrow />
                </Link>
              </div>
              <p className="mt-4 text-xs text-ink-mute">{t.coffees.priceOnRequest}</p>

              <h2 className="eyebrow mt-12">{t.coffees.specs}</h2>
              <dl className="mt-4 border-t border-line text-sm">
                {specs.map(([k, v]) => (
                  <div key={k} className="grid grid-cols-[9rem_1fr] gap-4 border-b border-line py-3">
                    <dt className="text-ink-mute">{k}</dt>
                    <dd className="text-ink">{v}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </div>
      </article>

      {origin && (
        <section className="bg-mist">
          <div className="wrap grid gap-10 py-14 md:grid-cols-12 md:gap-8 md:py-20">
            <div className="md:col-span-5">
              <p className="eyebrow">{t.coffees.aboutOrigin}</p>
              <h2 className="mt-4 font-display text-display-md">{originName}</h2>
            </div>
            <div className="md:col-span-6 md:col-start-7">
              <p className="text-lead text-ink-soft">{tr(origin.summary, locale)}</p>
              <TextLink to={href(locale, `/origins/${origin.slug}`)} className="mt-8">
                {originName}
              </TextLink>
            </div>
          </div>
        </section>
      )}

      {related.length > 0 && (
        <section className="wrap py-14 md:py-20">
          <h2 className="font-display text-display-sm">{fmt(t.coffees.moreFrom, { origin: originName ?? "" })}</h2>
          <div className="mt-8">
            <CoffeeTable coffees={related} locale={locale} t={t} showOrigin={false} />
          </div>
        </section>
      )}

      <TrayBar label={t.coffees.tray} cta={t.coffees.trayCta} clearLabel={t.coffees.trayClear} contactHref={href(locale, "/contact")} />
    </>
  );
}
