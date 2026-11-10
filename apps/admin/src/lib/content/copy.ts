import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { TAGS } from "@eset/shared/cache-tags";
import { read } from "@/lib/api";
import type * as M from "@api/lib/content/copy";

// Cached for a few minutes; saves made in this admin refresh it at once.
export { COPY_SECTIONS, flattenSection } from "@eset/shared/content/copy";

export async function getCopyOverrides() {
  "use cache";
  cacheLife("minutes");
  cacheTag(TAGS.copy);
  return read<typeof M.getCopyOverrides>("lib/content/copy#getCopyOverrides", []);
}
