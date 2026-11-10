import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { TAGS } from "@eset/shared/cache-tags";
import { read } from "@/lib/api";
import type * as M from "@api/lib/content/brand";

// Cached for a few minutes; saves made in this admin refresh it at once.

export async function getBrand() {
  "use cache";
  cacheLife("minutes");
  cacheTag(TAGS.brand);
  return read<typeof M.getBrand>("lib/content/brand#getBrand", []);
}
