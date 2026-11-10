import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { SiteFooter } from "@/components/site/footer";
import { fontVariables } from "@/components/site/fonts";
import { SiteHeader } from "@/components/site/header";
import { MobileActionBar } from "@/components/site/mobile-action-bar";
import { RevealObserver } from "@/components/site/reveal";
import { getBrand } from "@/lib/content/brand";
import { getMedia } from "@/lib/content/media";
import { getSiteName } from "@/lib/content/site-name";
import { getSettings, getYear } from "@/lib/data/site";
import { getDictionary, LOCALE_META, LOCALES, resolveLocale } from "@/lib/i18n";
import { href, SITE_URL } from "@eset/shared/i18n/paths";
import "../site.css";

export function generateStaticParams() {
  return LOCALES.map((lang) => ({ lang }));
}

export const viewport: Viewport = {
  themeColor: "#124234",
};

export async function generateMetadata({ params }: LayoutProps<"/[lang]">): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const [t, m] = await Promise.all([getDictionary(locale), getMedia()]);
  // Share image: the home hero from the admin, cropped to 1200 × 630 by Cloudinary.
  const hero = m["home.hero"];
  const ogImage = hero.replace(/(res\.cloudinary\.com\/[^/]+\/image\/upload\/)/, "$1f_jpg,q_auto,c_fill,w_1200,h_630/");
  return {
    metadataBase: new URL(SITE_URL),
    title: { default: `${t.meta.siteName} — ${t.meta.tagline}`, template: `%s — ${t.meta.siteName}` },
    description: t.meta.description,
    applicationName: t.meta.siteName,
    openGraph: {
      type: "website",
      siteName: t.meta.siteName,
      locale: LOCALE_META[locale].htmlLang,
      images: [
        {
          url: ogImage,
          width: 1200,
          height: 630,
        },
      ],
    },
    twitter: { card: "summary_large_image" },
  };
}

export default async function SiteLayout({ children, params }: LayoutProps<"/[lang]">) {
  const locale = await resolveLocale(params);
  const [t, settings, year, brand, siteName] = await Promise.all([getDictionary(locale), getSettings(), getYear(), getBrand(), getSiteName(locale)]);
  const meta = LOCALE_META[locale];
  const wa = settings.contact.whatsapp?.replace(/[^\d]/g, "");

  return (
    <html lang={meta.htmlLang} dir={meta.dir} className={fontVariables}>
      <body className="min-h-dvh">
        <SiteHeader locale={locale} t={t} brand={brand} />
        <main id="main">{children}</main>
        <Suspense fallback={null}>
          <RevealObserver />
        </Suspense>
        <SiteFooter locale={locale} t={t} settings={settings} year={year} brand={brand} siteName={siteName} />
        <MobileActionBar
          primary={{ href: href(locale, "/contact?type=sample"), label: t.nav.requestSamples }}
          secondary={wa ? { href: `https://wa.me/${wa}`, label: t.contact.whatsapp_label, external: true } : { href: href(locale, "/meeting"), label: t.contact.kinds.meeting }}
        />
      </body>
    </html>
  );
}
