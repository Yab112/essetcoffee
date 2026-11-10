import { BUSINESS_NAME } from "@eset/shared/brand";
import { getBaseDictionary } from "@api/lib/i18n";
import type { Locale } from "@eset/shared/i18n/config";
import { getCopyOverrides } from "@api/lib/content/copy";

// The business name as staff typed it in the admin (Brand, stored as the
// "Site name" text under Page text → Site name & search). Used wherever the
// admin names the business, and for email sender names, subjects and
// footers, so a rename shows everywhere at once.

/**
 * The site name (English by default), falling back to the built-in text,
 * then the env name. Never throws: email alerts must still go out if the
 * database is briefly unreachable.
 */
export async function getSiteName(locale: Locale = "en"): Promise<string> {
  try {
    const [overrides, base] = await Promise.all([getCopyOverrides(), getBaseDictionary(locale)]);
    const meta = overrides.meta?.siteName;
    return meta?.[locale]?.trim() || meta?.en?.trim() || base.meta.siteName || BUSINESS_NAME;
  } catch {
    return BUSINESS_NAME;
  }
}
