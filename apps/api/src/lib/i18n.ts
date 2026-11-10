import { applyCopy } from "@eset/shared/content/copy";
import { getBaseDictionary, type Dictionary, type Locale } from "@eset/shared/i18n";
import { getCopyOverrides } from "@api/lib/content/copy";

/** The site text for `locale`: the translation file, with any text edited in the admin on top. */
export async function getDictionary(locale: Locale): Promise<Dictionary> {
  const [base, overrides] = await Promise.all([getBaseDictionary(locale), getCopyOverrides()]);
  return applyCopy(base, overrides, locale);
}

export * from "@eset/shared/i18n";
