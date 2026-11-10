import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { TAGS } from "@eset/shared/cache-tags";
import { read } from "@/lib/api";
import type * as M from "@api/lib/content/brand";

/** The logo (Website → Brand), cached until it changes. */
export async function getBrand() {
  "use cache";
  cacheLife("max");
  cacheTag(TAGS.brand);
  return read<typeof M.getBrand>("lib/content/brand#getBrand", []);
}
