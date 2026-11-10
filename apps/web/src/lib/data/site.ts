import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { TAGS } from "@eset/shared/cache-tags";
import { read } from "@/lib/api";
import type * as M from "@api/lib/data/site";

// Website content from the API, cached until the admin changes it.

export type { CoffeeWithOrigin, SiteSettings } from "@api/lib/data/site";

export async function getCoffees() {
  "use cache";
  cacheLife("max");
  cacheTag(TAGS.coffees, TAGS.origins);
  return read<typeof M.getCoffees>("lib/data/site#getCoffees", []);
}

export async function getCoffee(slug: string) {
  "use cache";
  cacheLife("max");
  cacheTag(TAGS.coffees, TAGS.origins);
  return read<typeof M.getCoffee>("lib/data/site#getCoffee", [slug]);
}

export async function getOrigins() {
  "use cache";
  cacheLife("max");
  cacheTag(TAGS.origins);
  return read<typeof M.getOrigins>("lib/data/site#getOrigins", []);
}

export async function getOrigin(slug: string) {
  "use cache";
  cacheLife("max");
  cacheTag(TAGS.origins);
  return read<typeof M.getOrigin>("lib/data/site#getOrigin", [slug]);
}

export async function getPosts() {
  "use cache";
  cacheLife("max");
  cacheTag(TAGS.posts);
  return read<typeof M.getPosts>("lib/data/site#getPosts", []);
}

export async function getPost(slug: string) {
  "use cache";
  cacheLife("max");
  cacheTag(TAGS.posts);
  return read<typeof M.getPost>("lib/data/site#getPost", [slug]);
}

export async function getTeam() {
  "use cache";
  cacheLife("max");
  cacheTag(TAGS.team);
  return read<typeof M.getTeam>("lib/data/site#getTeam", []);
}

export async function getSettings() {
  "use cache";
  cacheLife("max");
  cacheTag(TAGS.settings);
  return read<typeof M.getSettings>("lib/data/site#getSettings", []);
}

/** The current year (footer), cached for a day. */
export async function getYear(): Promise<number> {
  "use cache";
  cacheLife("days");
  return new Date().getFullYear();
}
