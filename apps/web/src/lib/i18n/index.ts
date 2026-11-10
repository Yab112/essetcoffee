import "server-only";
import { notFound } from "next/navigation";
import { applyCopy } from "@eset/shared/content/copy";
import { getBaseDictionary, isLocale, type Dictionary, type Locale } from "@eset/shared/i18n";
import { getCopyOverrides } from "@/lib/content/copy";

/** The site text for `locale`: the translation file, with any text edited in the admin on top. */
export async function getDictionary(locale: Locale): Promise<Dictionary> {
  const [base, overrides] = await Promise.all([getBaseDictionary(locale), getCopyOverrides()]);
  return applyCopy(base, overrides, locale);
}

/** Resolve the `[lang]` param or 404. */
export async function resolveLocale(params: Promise<{ lang: string }>): Promise<Locale> {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  return lang;
}

export * from "@eset/shared/i18n";
