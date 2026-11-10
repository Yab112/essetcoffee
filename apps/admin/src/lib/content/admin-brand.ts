import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { TAGS } from "@eset/shared/cache-tags";
import { read } from "@/lib/api";
import type * as M from "@api/lib/content/admin-brand";

// Cached for a few minutes; saves made in this admin refresh it at once.

export async function getAdminBrand() {
  "use cache";
  cacheLife("minutes");
  cacheTag(TAGS.brand, TAGS.copy);
  return read<typeof M.getAdminBrand>("lib/content/admin-brand#getAdminBrand", []);
}
