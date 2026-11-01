import Link from "next/link";
import { Suspense } from "react";
import type { Dictionary } from "@/lib/i18n";
import { LOCALE_META, type Locale } from "@/lib/i18n/config";
import { href } from "@/lib/i18n/paths";
import { Arrow, Chevron, Close, Globe, MenuIcon } from "./icons";
import { Logo, type LogoBrand } from "./logo";
import { CloseOnNavigate, HeroWatcher, LanguageLinks, MenuClose, NavLink } from "./nav-client";

export function SiteHeader({ locale, t, brand }: { locale: Locale; t: Dictionary; brand: LogoBrand }) {
  const items = [
    { href: href(locale, "/coffees"), label: t.nav.coffees },
    { href: href(locale, "/origins"), label: t.nav.origins },
    { href: href(locale, "/quality"), label: t.nav.quality },
    { href: href(locale, "/export"), label: t.nav.export },
    { href: href(locale, "/about"), label: t.nav.about },
    { href: href(locale, "/journal"), label: t.nav.journal },
  ];

  return (
    <header className="site-header fixed inset-x-0 top-0 z-50">
      <Suspense fallback={null}>
        <HeroWatcher />
      </Suspense>
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:start-4 focus:top-4 focus:bg-paper focus:px-4 focus:py-2 focus:text-ink">
        {t.nav.skip}
      </a>
      <div className="wrap flex h-[var(--header-h)] items-center gap-8">
        <Link href={href(locale)} className="-my-2 shrink-0 py-2" aria-label={t.meta.siteName}>
          <Logo className="h-11 md:h-12" label={t.meta.siteName} brand={brand} />
        </Link>

        <nav aria-label="Main" className="hidden flex-1 justify-center lg:flex">
          <ul className="flex items-center gap-7 text-[0.9rem] font-medium xl:gap-9">
            {items.map((i) => (
              <li key={i.href}>
                <NavLink href={i.href}>{i.label}</NavLink>
              </li>
            ))}
          </ul>
        </nav>

        <div className="ms-auto flex items-center gap-2 lg:ms-0">
          <details className="relative">
            <summary
              className="flex h-10 cursor-pointer items-center gap-1.5 rounded-sm px-2.5 text-sm font-medium"
              aria-label={t.nav.language}
            >
              <Globe />
              <span className="uppercase">{locale}</span>
              <Chevron />
            </summary>
            <div className="menu-panel absolute end-0 top-full mt-2 min-w-48 flex-col border border-line bg-paper py-2 text-ink shadow-[0_12px_40px_-12px_rgb(0_0_0/0.25)]">
              <LanguageLinks current={locale} />
            </div>
          </details>

          <Link href={href(locale, "/contact?type=sample")} className="btn btn-primary hidden h-10 px-4 text-[0.85rem] sm:inline-flex">
            {t.nav.requestSamples}
          </Link>

          <details className="lg:hidden">
            <summary className="flex size-10 cursor-pointer items-center justify-center" aria-label={t.nav.menu}>
              <MenuIcon />
            </summary>
            <div className="menu-panel fixed inset-0 z-50 flex-col bg-forest-950 text-paper">
              <div className="wrap flex h-[var(--header-h)] items-center justify-between">
                <Logo className="h-9" label={t.meta.siteName} brand={brand} />
                <MenuClose label={t.nav.close}>
                  <Close />
                </MenuClose>
              </div>
              <CloseOnNavigate>
                <nav className="wrap flex flex-1 flex-col justify-center gap-1 pb-16">
                  {items.map((i, n) => (
                    <Link
                      key={i.href}
                      href={i.href}
                      className="flex items-baseline gap-4 border-b border-white/10 py-4 font-display text-4xl"
                    >
                      <span className="num w-6 font-sans text-xs text-forest-300">0{n + 1}</span>
                      {i.label}
                    </Link>
                  ))}
                  <Link href={href(locale, "/contact")} className="flex items-baseline gap-4 py-4 font-display text-4xl">
                    <span className="num w-6 font-sans text-xs text-forest-300">0{items.length + 1}</span>
                    {t.nav.contact}
                  </Link>
                  <Link href={href(locale, "/contact?type=sample")} className="btn btn-light mt-8 self-start">
                    {t.nav.requestSamples} <Arrow />
                  </Link>
                  <p className="mt-10 text-sm text-forest-300">{LOCALE_META[locale].native}</p>
                </nav>
              </CloseOnNavigate>
            </div>
          </details>
        </div>
      </div>
    </header>
  );
}
