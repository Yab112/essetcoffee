import "server-only";
import en from "@/lib/i18n/dictionaries/en";
import type { Locale } from "@/lib/i18n/config";
import { getCopyOverrides } from "./copy";

// The business name as the website shows it: "Site name" under Website → Page
// text → Site name & search, falling back to the translation file. Used for
// email sender names, subjects and footers so a rename in the admin reaches
// every email without a deploy.

export async function getSiteName(locale: Locale = "en"): Promise<string> {
  try {
    const meta = (await getCopyOverrides()).meta?.siteName;
    return meta?.[locale]?.trim() || meta?.en?.trim() || en.meta.siteName;
  } catch {
    // No database (e.g. a broken connection while sending an alert): keep going.
    return en.meta.siteName;
  }
}
