import "server-only";
import { BUSINESS_NAME } from "@/components/brand";
import { getBaseDictionary } from "@/lib/i18n";
import { getCopyOverrides } from "./copy";

// The business name as staff typed it in the admin (Brand, stored as the
// "Site name" text under Page text → Site name & search). Used wherever the
// admin names the business, so a rename shows everywhere at once.

/** The site name in English (admin UI language), falling back to the built-in text, then the env name. */
export async function getSiteName(): Promise<string> {
  const [overrides, base] = await Promise.all([getCopyOverrides(), getBaseDictionary("en")]);
  return overrides.meta?.siteName?.en?.trim() || base.meta.siteName || BUSINESS_NAME;
}
