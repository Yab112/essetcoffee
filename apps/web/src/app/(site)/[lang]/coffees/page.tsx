import type { Metadata } from "next";
import { OfferList, type OfferItem } from "@/components/site/offer-list";
import { lotTableLabels, PageIntro } from "@/components/site/parts";
import { TrayBar } from "@/components/site/sample-tray";
import { getCoffees } from "@/lib/data/site";
import { getDictionary, resolveLocale, splitNotes, tr } from "@/lib/i18n";
import { localeAlternates } from "@/lib/i18n/metadata";
import { href } from "@eset/shared/i18n/paths";

export async function generateMetadata({ params }: PageProps<"/[lang]/coffees">): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const t = await getDictionary(locale);
  return { title: t.coffees.title, description: t.coffees.intro, alternates: localeAlternates(locale, "/coffees") };
}

export default async function CoffeesPage({ params }: PageProps<"/[lang]/coffees">) {
  const locale = await resolveLocale(params);
  const [t, coffees] = await Promise.all([getDictionary(locale), getCoffees()]);

  const items: OfferItem[] = coffees.map((c) => ({
    id: c.id,
    slug: c.slug,
    lotCode: c.lotCode,
    name: tr(c.name, locale),
    origin: c.origin ? tr(c.origin.name, locale) : "—",
    originSlug: c.origin?.slug ?? "",
    process: c.process,
    processLabel: t.process[c.process],
    grade: c.grade,
    tier: c.tier,
    tierLabel: t.tier[c.tier],
    altitude:
      c.altitudeMin || c.altitudeMax
        ? `${[c.altitudeMin, c.altitudeMax].filter(Boolean).map((n) => n!.toLocaleString("en-US")).join("–")} ${t.common.masl}`
        : "—",
    notes: splitNotes(c.notes, locale),
    status: c.status,
    statusLabel: t.status[c.status],
    cropYear: c.cropYear ?? "",
    bags: c.bagsAvailable,
    image: c.images[0] ?? null,
    href: href(locale, `/coffees/${c.slug}`),
  }));

  const open = coffees.filter((c) => c.status !== "sold_out");
  const origins = new Set(open.map((c) => c.originId).filter(Boolean));
  const summary: [string, number][] = [
    [t.home.offerNow, open.length],
    [t.nav.origins, origins.size],
    [t.tier.specialty, open.filter((c) => c.tier === "specialty").length],
  ];

  return (
    <>
      <PageIntro label={t.nav.coffees} title={t.coffees.title} body={t.coffees.intro} wide>
        <dl className="grid grid-cols-3 border-t border-line md:border-t-0 md:border-s md:ps-8">
          {summary.map(([k, v]) => (
            <div key={k} className="pt-5 md:pt-0">
              <dt className="eyebrow">{k}</dt>
              <dd className="num mt-2 font-display text-[2.6rem] leading-none text-forest">{v}</dd>
            </div>
          ))}
        </dl>
      </PageIntro>
      <section className="wrap pb-20 md:pb-24">
        <OfferList
          items={items}
          labels={{
            table: lotTableLabels(t),
            fileName: `${t.meta.siteName} ${t.coffees.title}`.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-"),
            all: t.coffees.filterAll,
            process: t.coffees.filterProcess,
            tier: t.coffees.filterTier,
            origin: t.coffees.filterOrigin,
            status: t.coffees.filterStatus,
            clear: t.coffees.clear,
            results: t.coffees.results,
            empty: t.coffees.empty,
            downloadCsv: t.coffees.downloadCsv,
          }}
        />
      </section>
      <TrayBar label={t.coffees.tray} cta={t.coffees.trayCta} clearLabel={t.coffees.trayClear} contactHref={href(locale, "/contact")} />
    </>
  );
}
