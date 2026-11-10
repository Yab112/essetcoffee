import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { TAGS } from "@eset/core/cache-tags";
import { read } from "@/lib/api";
import type * as M from "@api/lib/content/copy";

export { applyCopy } from "@eset/core/content/copy";

/** Text edited in the admin (Website → Page text), cached until it changes. */
export async function getCopyOverrides() {
  "use cache";
  cacheLife("max");
  cacheTag(TAGS.copy);
  return read<typeof M.getCopyOverrides>("lib/content/copy#getCopyOverrides", []);
}
