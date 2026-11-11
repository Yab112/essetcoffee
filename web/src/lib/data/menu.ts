import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { TAGS } from "@eset/core/cache-tags";
import { cafeNow } from "@eset/core/menu-time";
import { read } from "@/lib/api";
import type * as M from "@api/lib/data/menu";

/** The café menu (/menu), cached until the admin saves a change. */
export async function getPublicMenu() {
  "use cache";
  cacheLife("max");
  cacheTag(TAGS.menu);
  return read<typeof M.getPublicMenu>("lib/data/menu#getPublicMenu", []);
}

/** The footer note under the menu. */
export async function getPublicMenuSettings() {
  "use cache";
  cacheLife("max");
  cacheTag(TAGS.menu);
  return read<typeof M.getPublicMenuSettings>("lib/data/menu#getPublicMenuSettings", []);
}

/**
 * The café's date ("YYYY-MM-DD") when the menu was last refreshed. The API
 * refreshes the menu when the café's day changes, so this is today's date for
 * the first paint; the page then checks the guest's own clock.
 */
export async function getMenuDay() {
  "use cache";
  cacheLife("max");
  cacheTag(TAGS.menu);
  return cafeNow().date;
}
