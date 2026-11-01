import type { Metadata } from "next";
import { OfferList, type OfferItem } from "@/components/site/offer-list";
import { PageIntro } from "@/components/site/parts";
import { TrayBar } from "@/components/site/sample-tray";
import { getCoffees } from "@/lib/data/site";
import { getDictionary, resolveLocale, splitNotes, tr } from "@/lib/i18n";
import { localeAlternates } from "@/lib/i18n/metadata";
import { href } from "@/lib/i18n/paths";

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
        ? `${[c.altitudeMin, c.altitudeMax].filter(Boolean).map((n) => n!.toLocaleString("en-US")).join("–")} m`
        : "—",
    notes: splitNotes(c.notes, locale),
    status: c.status,
    statusLabel: t.status[c.status],
    cropYear: c.cropYear ?? "",
    bags: c.bagsAvailable,
    image: c.images[0] ?? null,
    href: href(locale, `/coffees/${c.slug}`),
  }));

  return (
    <>
      <PageIntro label={t.nav.coffees} title={t.coffees.title} body={t.coffees.intro} />
      <section className="wrap pb-28 md:pb-40">
        <OfferList
          items={items}
          labels={{
            all: t.coffees.filterAll,
            process: t.coffees.filterProcess,
            tier: t.coffees.filterTier,
            origin: t.coffees.filterOrigin,
            status: t.coffees.filterStatus,
            clear: t.coffees.clear,
            results: t.coffees.results,
            empty: t.coffees.empty,
            addSample: t.coffees.addSample,
            added: t.coffees.added,
            downloadCsv: t.coffees.downloadCsv,
            colLot: t.common.lot,
            colProcess: t.common.process,
            colGrade: t.common.grade,
            colAltitude: t.common.altitude,
            colNotes: t.common.notes,
            colStatus: t.common.status,
          }}
        />
      </section>
      <TrayBar label={t.coffees.tray} cta={t.coffees.trayCta} clearLabel={t.coffees.trayClear} contactHref={href(locale, "/contact")} />
    </>
  );
}
