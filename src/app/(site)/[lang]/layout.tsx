import type { Metadata, Viewport } from "next";
import { SiteFooter } from "@/components/site/footer";
import { fontVariables } from "@/components/site/fonts";
import { SiteHeader } from "@/components/site/header";
import { getBrand } from "@/lib/content/brand";
import { getSettings, getYear } from "@/lib/data/site";
import { getDictionary, LOCALE_META, LOCALES, resolveLocale } from "@/lib/i18n";
import { SITE_URL } from "@/lib/i18n/paths";
import "../site.css";

export function generateStaticParams() {
  return LOCALES.map((lang) => ({ lang }));
}

export const viewport: Viewport = {
  themeColor: "#124234",
};

export async function generateMetadata({ params }: LayoutProps<"/[lang]">): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const t = await getDictionary(locale);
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
          url: "https://res.cloudinary.com/dqho0rsp3/image/upload/f_jpg,q_auto,c_fill,w_1200,h_630/v1734363426/DJI_0694_cul5sh.jpg",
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
  const [t, settings, year, brand] = await Promise.all([getDictionary(locale), getSettings(), getYear(), getBrand()]);
  const meta = LOCALE_META[locale];

  return (
    <html lang={meta.htmlLang} dir={meta.dir} className={fontVariables}>
      <body className="min-h-dvh">
        <SiteHeader locale={locale} t={t} brand={brand} />
        <main id="main">{children}</main>
        <SiteFooter locale={locale} t={t} settings={settings} year={year} brand={brand} />
      </body>
    </html>
  );
}
