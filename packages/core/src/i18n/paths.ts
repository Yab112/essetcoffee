import type { Locale } from "./config";

/** Build a localized href: href("ar", "/coffees") -> "/ar/coffees". */
export function href(locale: Locale, path = "/") {
  const clean = path === "/" ? "" : path.startsWith("/") ? path : `/${path}`;
  return `/${locale}${clean}`;
}

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.esetcoffee.com").replace(/\/$/, "");
