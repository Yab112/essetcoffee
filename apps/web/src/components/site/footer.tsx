import Link from "next/link";
import type { SiteSettings } from "@/lib/data/site";
import type { Dictionary } from "@/lib/i18n";
import { LOCALE_META, LOCALES, type Locale } from "@eset/shared/i18n/config";
import { href } from "@eset/shared/i18n/paths";
import { ArrowUpRight } from "./icons";
import { Logo, type LogoBrand } from "./logo";
import { NewsletterSignup } from "./newsletter-signup";

export function SiteFooter({
  locale,
  t,
  settings,
  year,
  brand,
  siteName,
}: { locale: Locale; t: Dictionary; settings: SiteSettings; year: number; brand: LogoBrand; siteName: string }) {
  const { contact, social } = settings;
  const explore = [
    ["/coffees", t.nav.coffees],
    ["/origins", t.nav.origins],
    ["/quality", t.nav.quality],
    ["/export", t.nav.export],
  ] as const;
  const company = [
    ["/about", t.nav.about],
    ["/journal", t.nav.journal],
    ["/meeting", t.nav.meeting],
    ["/contact", t.nav.contact],
  ] as const;
  const socials = Object.entries(social).filter(([, url]) => !!url) as [string, string][];

  return (
    <footer className="overflow-hidden bg-forest-950 text-paper">
      <div className="wrap pt-20 pb-10 md:pt-20">
        <div className="grid gap-14 md:grid-cols-12">
          <div className="md:col-span-5">
            <Logo className="h-14 text-paper md:h-16" label={siteName} brand={brand} />
            <p className="mt-8 max-w-sm text-[0.95rem] leading-relaxed text-forest-300">{t.footer.blurb}</p>
            <div className="mt-8 space-y-1.5 text-sm">
              {contact.email && (
                <a href={`mailto:${contact.email}`} className="link block w-fit">
                  {contact.email}
                </a>
              )}
              {contact.phone && (
                <a href={`tel:${contact.phone.replace(/\s/g, "")}`} className="link num block w-fit" dir="ltr">
                  {contact.phone}
                </a>
              )}
            </div>
            <div className="mt-10">
              <NewsletterSignup locale={locale} t={t.newsletter} />
            </div>
          </div>

          <nav className="grid grid-cols-2 gap-10 sm:grid-cols-3 md:col-span-7" aria-label="Footer">
            <div>
              <p className="eyebrow text-forest-300!">{t.footer.explore}</p>
              <ul className="mt-5 space-y-3 text-[0.95rem]">
                {explore.map(([p, label]) => (
                  <li key={p}>
                    <Link href={href(locale, p)} className="link">
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <p className="eyebrow text-forest-300!">{t.footer.company}</p>
              <ul className="mt-5 space-y-3 text-[0.95rem]">
                {company.map(([p, label]) => (
                  <li key={p}>
                    <Link href={href(locale, p)} className="link">
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
            {socials.length > 0 && (
              <div>
                <p className="eyebrow text-forest-300!">{t.footer.follow}</p>
                <ul className="mt-5 space-y-3 text-[0.95rem]">
                  {socials.map(([name, url]) => (
                    <li key={name}>
                      <a href={url} target="_blank" rel="noreferrer" className="link inline-flex items-center gap-1 capitalize">
                        {name === "tiktok" ? "TikTok" : name === "youtube" ? "YouTube" : name === "linkedin" ? "LinkedIn" : name}
                        <ArrowUpRight className="size-3 opacity-60" />
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </nav>
        </div>

        {contact.offices.length > 0 && (
          <div className="mt-20 grid gap-8 border-t border-white/10 pt-10 sm:grid-cols-2 md:grid-cols-4">
            {contact.offices.map((o) => (
              <div key={o.city}>
                <p className="font-display text-2xl">{o.city}</p>
                <p className="mt-1 text-sm text-forest-300">{o.country}</p>
                {o.address && <p className="mt-2 text-sm whitespace-pre-line text-forest-300">{o.address}</p>}
              </div>
            ))}
          </div>
        )}

        <div className="mt-16 flex flex-col gap-6 border-t border-white/10 pt-8 text-xs text-forest-300 md:flex-row md:items-center md:justify-between">
          <p>
            © {year} {siteName}. {t.footer.rights}
          </p>
          <ul className="flex flex-wrap gap-x-5 gap-y-2">
            {LOCALES.map((l) => (
              <li key={l}>
                <Link
                  href={href(l)}
                  lang={LOCALE_META[l].htmlLang}
                  hrefLang={LOCALE_META[l].htmlLang}
                  aria-current={l === locale ? "true" : undefined}
                  className="link aria-[current]:text-paper"
                >
                  {LOCALE_META[l].native}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <p aria-hidden className="wordmark wrap -mb-[0.12em] font-display whitespace-nowrap text-forest-900 select-none">
        <Wordmark name={siteName} />
      </p>
    </footer>
  );
}

/** The site name set large; the last word in the light italic, as in the headlines. */
function Wordmark({ name }: { name: string }) {
  const words = name.trim().split(/\s+/);
  if (words.length < 2) return <>{name}</>;
  const last = words.pop();
  return (
    <>
      {words.join(" ")} <em>{last}</em>
    </>
  );
}
