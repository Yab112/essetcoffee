"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { LOCALE_META, LOCALES, type Locale } from "@eset/shared/i18n/config";

// The only client code in the header: active-link state and the language
// switcher, both of which need the current path.

export function NavLink({
  href,
  children,
  className = "",
  plain,
  prefetch,
}: {
  href: string;
  /** false: don't fetch the page ahead (secondary links in the header). */
  prefetch?: false;
  children: React.ReactNode;
  className?: string;
  /** No underline-draw styling (the mobile menu sets its own). */
  plain?: boolean;
}) {
  const path = usePathname();
  const active = path === href || path.startsWith(`${href}/`);
  return (
    <Link href={href} prefetch={prefetch} aria-current={active ? "page" : undefined} className={`${plain ? "" : "link nav-link"} ${className}`}>
      {children}
    </Link>
  );
}

function swapLocale(path: string, to: Locale) {
  const parts = path.split("/");
  parts[1] = to;
  return parts.join("/") || `/${to}`;
}

export function LanguageLinks({ current, className = "", dark }: { current: Locale; className?: string; dark?: boolean }) {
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
            className={`flex min-h-11 items-center justify-between gap-6 px-4 py-2.5 text-sm aria-[current]:font-semibold ${dark ? "px-0 hover:text-sun" : "hover:bg-mist"}`}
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

/**
 * The phone menu: a full-height sheet. Focus moves into it and is kept there,
 * Esc or the close button shuts it and returns focus to the menu button, the
 * page behind does not scroll, and tapping a link closes it.
 */
export function MobileMenu({
  label,
  closeLabel,
  icon,
  closeIcon,
  logo,
  children,
}: {
  label: string;
  closeLabel: string;
  icon: React.ReactNode;
  closeIcon: React.ReactNode;
  logo: React.ReactNode;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const el = panel.current;
    if (!open || !el) return;
    const root = document.documentElement;
    root.style.overflow = "hidden";
    const focusable = () => [...el.querySelectorAll<HTMLElement>("a[href], button")];
    focusable()[0]?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") return setOpen(false);
      if (e.key !== "Tab") return;
      const list = focusable();
      const first = list[0];
      const last = list[list.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    const onWide = () => matchMedia("(min-width: 1024px)").matches && setOpen(false);
    document.addEventListener("keydown", onKey);
    window.addEventListener("resize", onWide);
    const btn = button.current;
    return () => {
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onWide);
      root.style.overflow = "";
      btn?.focus({ preventScroll: true });
    };
  }, [open]);

  return (
    <div className="lg:hidden">
      <button
        ref={button}
        type="button"
        aria-label={label}
        aria-expanded={open}
        aria-controls="site-menu"
        onClick={() => setOpen(true)}
        className="-me-2 flex size-11 cursor-pointer items-center justify-center"
      >
        {icon}
      </button>
      <div
        id="site-menu"
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        hidden={!open}
        className="mm fixed inset-0 z-[60] flex flex-col overflow-y-auto overscroll-contain bg-forest-950 text-paper"
        onClick={(e) => (e.target as HTMLElement).closest("a") && setOpen(false)}
      >
        <div className="wrap flex h-[var(--header-h)] shrink-0 items-center justify-between">
          {logo}
          <button
            type="button"
            aria-label={closeLabel}
            onClick={() => setOpen(false)}
            className="-me-2 flex size-11 cursor-pointer items-center justify-center"
          >
            {closeIcon}
          </button>
        </div>
        {children}
      </div>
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
