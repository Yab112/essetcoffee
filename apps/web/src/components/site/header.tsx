import Link from "next/link";
import { Suspense } from "react";
import type { Dictionary } from "@/lib/i18n";
import type { Locale } from "@eset/shared/i18n/config";
import { href } from "@eset/shared/i18n/paths";
import { Arrow, Chevron, Close, Globe, MenuIcon } from "./icons";
import { Logo, type LogoBrand } from "./logo";
import { HeroWatcher, LanguageLinks, MobileMenu, NavLink } from "./nav-client";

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
        <Link href={href(locale)} className="-my-2 shrink-0 py-2 transition-opacity hover:opacity-80" aria-label={t.meta.siteName}>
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
              className="flex h-11 cursor-pointer items-center gap-1.5 rounded-sm px-2.5 text-sm font-medium"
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

          <NavLink href={href(locale, "/meeting")} prefetch={false} className="hidden px-2 text-[0.85rem] font-semibold xl:inline-block">
            {t.nav.meeting}
          </NavLink>
          <Link href={href(locale, "/contact?type=sample")} className="btn btn-primary hidden h-11 px-4 text-[0.85rem] sm:inline-flex">
            {t.nav.requestSamples}
          </Link>

          <MobileMenu
            label={t.nav.menu}
            closeLabel={t.nav.close}
            icon={<MenuIcon />}
            closeIcon={<Close />}
            logo={<Logo className="h-9" label={t.meta.siteName} brand={brand} />}
          >
            <nav aria-label="Main" className="wrap flex flex-1 flex-col justify-center-safe gap-0.5 pt-4 pb-10">
              {[...items, { href: href(locale, "/meeting"), label: t.nav.meeting }, { href: href(locale, "/contact"), label: t.nav.contact }].map((i, n) => (
                <NavLink
                  key={i.href}
                  href={i.href}
                  plain
                  className="mm-item flex min-h-14 items-baseline gap-4 border-b border-white/10 py-3 font-display text-[clamp(1.9rem,8vw,2.6rem)] leading-tight aria-[current=page]:text-sun"
                >
                  <span className="num w-6 shrink-0 font-sans text-xs text-forest-300">{String(n + 1).padStart(2, "0")}</span>
                  {i.label}
                </NavLink>
              ))}
              <div className="mm-item mt-8 flex flex-wrap gap-3">
                <Link href={href(locale, "/contact?type=sample")} className="btn btn-light">
                  {t.nav.requestSamples} <Arrow />
                </Link>
              </div>
              <div className="mm-item mt-8">
                <p className="eyebrow text-forest-300!">{t.nav.language}</p>
                <LanguageLinks current={locale} dark className="mt-2 grid grid-cols-2 gap-x-6 text-paper" />
              </div>
            </nav>
          </MobileMenu>
        </div>
      </div>
    </header>
  );
}
