import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { TAGS } from "@eset/shared/cache-tags";
import { read } from "@/lib/api";
import type * as M from "@api/lib/content/media";

// Cached for a few minutes; saves made in this admin refresh it at once.
export { MEDIA_SLOTS } from "@eset/shared/content/media";

export async function getMedia() {
  "use cache";
  cacheLife("minutes");
  cacheTag(TAGS.media);
  return read<typeof M.getMedia>("lib/content/media#getMedia", []);
}

export async function getMediaLists() {
  "use cache";
  cacheLife("minutes");
  cacheTag(TAGS.media);
  return read<typeof M.getMediaLists>("lib/content/media#getMediaLists", []);
}
