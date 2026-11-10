// Locale config shared by server and client code. No server-only imports here.

export const LOCALES = ["en", "ar", "zh", "am"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "en";
/** Request header the proxy sets on website requests: the locale in the address. */
export const LOCALE_HEADER = "x-site-locale";

export const LOCALE_META: Record<Locale, { label: string; native: string; dir: "ltr" | "rtl"; htmlLang: string }> = {
  en: { label: "English", native: "English", dir: "ltr", htmlLang: "en" },
  ar: { label: "Arabic", native: "العربية", dir: "rtl", htmlLang: "ar" },
  zh: { label: "Chinese", native: "中文", dir: "ltr", htmlLang: "zh-Hans" },
  am: { label: "Amharic", native: "አማርኛ", dir: "ltr", htmlLang: "am" },
};

export const isLocale = (value: string | undefined | null): value is Locale =>
  !!value && (LOCALES as readonly string[]).includes(value);

/** A translatable text value. English is the source of truth. */
export type Localized = Partial<Record<Locale, string>>;

/** Pick the text for a locale, falling back to English. */
export function tr(value: Localized | null | undefined, locale: Locale): string {
  if (!value) return "";
  return value[locale]?.trim() || value.en || "";
}

/** Cup notes are stored as "Jasmine, Bergamot, Peach"; split them for display. */
export function splitNotes(value: Localized | null | undefined, locale: Locale): string[] {
  return tr(value, locale)
    .split(/[,،、，]/)
    .map((s) => s.trim())
    .filter(Boolean);
}
