import { applyCopy } from "@eset/core/content/copy";
import { getBaseDictionary, type Dictionary, type Locale } from "@eset/core/i18n";
import { getCopyOverrides } from "@api/lib/content/copy";

/** The site text for `locale`: the translation file, with any text edited in the admin on top. */
export async function getDictionary(locale: Locale): Promise<Dictionary> {
  const [base, overrides] = await Promise.all([getBaseDictionary(locale), getCopyOverrides()]);
  return applyCopy(base, overrides, locale);
}

export * from "@eset/core/i18n";
