import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { TAGS } from "@eset/shared/cache-tags";
import { read } from "@/lib/api";
import type * as M from "@api/lib/content/site-name";
import type { Locale } from "@eset/shared/i18n/config";

// Cached for a few minutes; saves made in this admin refresh it at once.

export async function getSiteName(locale: Locale = "en") {
  "use cache";
  cacheLife("minutes");
  cacheTag(TAGS.copy);
  return read<typeof M.getSiteName>("lib/content/site-name#getSiteName", [locale]);
}
