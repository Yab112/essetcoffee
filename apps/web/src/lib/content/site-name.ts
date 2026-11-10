import "server-only";
import { BUSINESS_NAME } from "@eset/shared/brand";
import { getBaseDictionary, type Locale } from "@eset/shared/i18n";
import { getCopyOverrides } from "./copy";

/** The site name as edited in the admin (Page text → Site name), else the built-in text. */
export async function getSiteName(locale: Locale = "en"): Promise<string> {
  try {
    const [overrides, base] = await Promise.all([getCopyOverrides(), getBaseDictionary(locale)]);
    const meta = overrides.meta?.siteName;
    return meta?.[locale]?.trim() || meta?.en?.trim() || base.meta.siteName || BUSINESS_NAME;
  } catch {
    return BUSINESS_NAME;
  }
}
