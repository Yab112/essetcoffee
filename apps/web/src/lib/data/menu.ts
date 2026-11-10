import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { TAGS } from "@eset/shared/cache-tags";
import { read } from "@/lib/api";
import type * as M from "@api/lib/data/menu";

/** The café menu (/menu), cached until the admin saves a change. */
export async function getPublicMenu() {
  "use cache";
  cacheLife("max");
  cacheTag(TAGS.menu);
  return read<typeof M.getPublicMenu>("lib/data/menu#getPublicMenu", []);
}
