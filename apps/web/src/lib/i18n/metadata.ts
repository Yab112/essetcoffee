import type { Metadata } from "next";
import { LOCALE_META, LOCALES, type Locale } from "@eset/shared/i18n/config";
import { href, SITE_URL } from "@eset/shared/i18n/paths";

/** Canonical + hreflang alternates for a localized path. */
export function localeAlternates(locale: Locale, path: string): Metadata["alternates"] {
  return {
    canonical: `${SITE_URL}${href(locale, path)}`,
    languages: {
      ...Object.fromEntries(LOCALES.map((l) => [LOCALE_META[l].htmlLang, `${SITE_URL}${href(l, path)}`])),
      "x-default": `${SITE_URL}${href("en", path)}`,
    },
  };
}
