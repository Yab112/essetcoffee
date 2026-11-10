import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { TAGS } from "@eset/shared/cache-tags";
import { read } from "@/lib/api";
import type * as M from "@api/lib/content/media";

/** Photo and video slots (Website → Photos), cached until they change. */
export async function getMedia() {
  "use cache";
  cacheLife("max");
  cacheTag(TAGS.media);
  return read<typeof M.getMedia>("lib/content/media#getMedia", []);
}

export async function getMediaLists() {
  "use cache";
  cacheLife("max");
  cacheTag(TAGS.media);
  return read<typeof M.getMediaLists>("lib/content/media#getMediaLists", []);
}
