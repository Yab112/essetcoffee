import { getMedia } from "@/lib/content/media";
import { getDictionary, LOCALES } from "@/lib/i18n";
import { href } from "@eset/shared/i18n/paths";
import { Img } from "./img";
import { NotFoundText, type NotFoundCopy } from "./not-found-text";

/** The branded 404 body: big serif numeral, the message, ways back in, and a farm photo. */
export async function NotFoundPage({ locale }: { locale?: string } = {}) {
  const [m, ...dicts] = await Promise.all([getMedia(), ...LOCALES.map((l) => getDictionary(l))]);
  const copy: Record<string, NotFoundCopy> = Object.fromEntries(
    LOCALES.map((l, i) => {
      const t = dicts[i];
      return [
        l,
        {
          title: t.notFound.title,
          body: t.notFound.body,
          home: { label: t.notFound.home, href: href(l) },
          links: [
            { label: t.coffees.title, href: href(l, "/coffees") },
            { label: t.nav.origins, href: href(l, "/origins") },
            { label: t.nav.contact, href: href(l, "/contact") },
          ],
        },
      ];
    }),
  );
  const photo = m["notFound.photo"];

  return (
    <section className="wrap grid gap-12 pt-[calc(var(--header-h)+3rem)] pb-16 md:grid-cols-12 md:items-center md:gap-8 md:pt-[calc(var(--header-h)+4.5rem)] md:pb-24">
      <div className={photo ? "md:col-span-6" : "md:col-span-8"}>
        <NotFoundText copy={copy} locale={locale} />
      </div>
      {photo && (
        <div className="photo hidden aspect-[4/5] md:col-span-5 md:col-start-8 md:block">
          <Img src={photo} fill sizes="40vw" className="object-cover" />
        </div>
      )}
    </section>
  );
}
