import type { Metadata } from "next";
import { headers } from "next/headers";
import { SiteFooter } from "@/components/site/footer";
import { fontVariables } from "@/components/site/fonts";
import { SiteHeader } from "@/components/site/header";
import { NotFoundPage } from "@/components/site/not-found-page";
import { getBrand } from "@/lib/content/brand";
import { getSiteName } from "@/lib/content/site-name";
import { getSettings, getYear } from "@/lib/data/site";
import { getDictionary } from "@/lib/i18n";
import { DEFAULT_LOCALE, isLocale, LOCALE_HEADER, LOCALE_META } from "@eset/shared/i18n/config";
import "./(site)/site.css";

// Any address that matches no page (e.g. /en/nope): the branded 404 with the
// website header and footer, in the language of the address (set by the proxy).
// Unknown lots, posts and regions use (site)/[lang]/not-found.tsx instead.
// Reads a request header, so it renders per request (fine for a 404).
export const instant = false;

async function locale() {
  const l = (await headers()).get(LOCALE_HEADER);
  return isLocale(l) ? l : DEFAULT_LOCALE;
}

export async function generateMetadata(): Promise<Metadata> {
  const t = await getDictionary(await locale());
  return { title: `${t.notFound.title} — ${t.meta.siteName}` };
}

export default async function GlobalNotFound() {
  const l = await locale();
  const [t, settings, year, brand, siteName] = await Promise.all([getDictionary(l), getSettings(), getYear(), getBrand(), getSiteName(l)]);
  const meta = LOCALE_META[l];
  return (
    <html lang={meta.htmlLang} dir={meta.dir} className={fontVariables}>
      <body className="min-h-dvh">
        <SiteHeader locale={l} t={t} brand={brand} />
        <main id="main">
          <NotFoundPage locale={l} />
        </main>
        <SiteFooter locale={l} t={t} settings={settings} year={year} brand={brand} siteName={siteName} />
      </body>
    </html>
  );
}
