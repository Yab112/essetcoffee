"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { LOCALE_META, LOCALES, type Locale } from "@/lib/i18n/config";

// The only client code in the header: active-link state and the language
// switcher, both of which need the current path.

export function NavLink({ href, children, className = "" }: { href: string; children: React.ReactNode; className?: string }) {
  const path = usePathname();
  const active = path === href || path.startsWith(`${href}/`);
  return (
    <Link href={href} aria-current={active ? "page" : undefined} className={`link ${className}`}>
      {children}
    </Link>
  );
}

function swapLocale(path: string, to: Locale) {
  const parts = path.split("/");
  parts[1] = to;
  return parts.join("/") || `/${to}`;
}

export function LanguageLinks({ current, className = "" }: { current: Locale; className?: string }) {
  const path = usePathname();
  return (
    <ul className={className}>
      {LOCALES.map((l) => (
        <li key={l}>
          <Link
            href={swapLocale(path, l)}
            hrefLang={LOCALE_META[l].htmlLang}
            lang={LOCALE_META[l].htmlLang}
            aria-current={l === current ? "true" : undefined}
            className="flex items-center justify-between gap-6 px-4 py-2.5 text-sm hover:bg-mist aria-[current]:font-semibold"
            onClick={(e) => (e.currentTarget.closest("details") as HTMLDetailsElement | null)?.removeAttribute("open")}
          >
            <span>{LOCALE_META[l].native}</span>
            <span className="text-xs text-ink-mute uppercase">{l}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function MenuClose({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      className="flex size-10 items-center justify-center"
      onClick={(e) => (e.currentTarget.closest("details") as HTMLDetailsElement | null)?.removeAttribute("open")}
    >
      {children}
    </button>
  );
}

/** Closes the mobile <details> menu after a link is tapped. */
export function CloseOnNavigate({ children }: { children: React.ReactNode }) {
  return (
    <div
      onClick={(e) => {
        if ((e.target as HTMLElement).closest("a")) {
          (e.currentTarget.closest("details") as HTMLDetailsElement | null)?.removeAttribute("open");
        }
      }}
      className="contents"
    >
      {children}
    </div>
  );
}

/**
 * Tells the header whether the current page opens with a photo hero.
 * CSS alone (`body:has([data-hero])`) is fooled after client navigation:
 * Next keeps visited pages in the DOM, hidden, so a previous page's hero still
 * matches. This checks for a *visible* hero after every route change.
 */
export function HeroWatcher() {
  const path = usePathname();
  useEffect(() => {
    const root = document.documentElement;
    const check = () => {
      const visible = [...document.querySelectorAll("[data-hero]")].some((el) => el.checkVisibility());
      root.toggleAttribute("data-has-hero", visible);
      root.setAttribute("data-hero-checked", "");
    };
    check();
    // The new page may paint a frame later than this effect.
    const id = requestAnimationFrame(check);
    return () => cancelAnimationFrame(id);
  }, [path]);
  return null;
}
