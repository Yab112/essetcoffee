import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { In } from "typeorm";
import { coffeeRepo, originRepo, postRepo, settingRepo, teamRepo } from "@/lib/db";
import type { Coffee, Origin, Post, TeamMember } from "@/lib/db/content-entities";

// Public, cached reads for the website. Every function is cached forever and
// tagged; admin saves call updateTag() with the same tag, so pages stay static
// and fast but show edits on the next request.

export const TAGS = {
  coffees: "coffees",
  origins: "origins",
  posts: "posts",
  team: "team",
  settings: "settings",
} as const;

// Strip TypeORM prototypes so cached values are plain, serialisable objects.
const plain = <T,>(v: T): T => JSON.parse(JSON.stringify(v));

export type CoffeeWithOrigin = Coffee & { origin: Origin | null };

export async function getCoffees(): Promise<CoffeeWithOrigin[]> {
  "use cache";
  cacheLife("max");
  cacheTag(TAGS.coffees, TAGS.origins);
  const rows = await (await coffeeRepo()).find({
    where: { published: true },
    relations: { origin: true },
    order: { sortOrder: "ASC", createdAt: "DESC" },
  });
  return plain(rows) as CoffeeWithOrigin[];
}

export async function getCoffee(slug: string): Promise<CoffeeWithOrigin | null> {
  "use cache";
  cacheLife("max");
  cacheTag(TAGS.coffees, TAGS.origins);
  const row = await (await coffeeRepo()).findOne({ where: { slug, published: true }, relations: { origin: true } });
  return row ? (plain(row) as CoffeeWithOrigin) : null;
}

export async function getOrigins(): Promise<Origin[]> {
  "use cache";
  cacheLife("max");
  cacheTag(TAGS.origins);
  const rows = await (await originRepo()).find({ where: { published: true }, order: { sortOrder: "ASC" } });
  return plain(rows);
}

export async function getOrigin(slug: string): Promise<Origin | null> {
  "use cache";
  cacheLife("max");
  cacheTag(TAGS.origins);
  const row = await (await originRepo()).findOneBy({ slug, published: true });
  return row ? plain(row) : null;
}

export async function getPosts(): Promise<Post[]> {
  "use cache";
  cacheLife("max");
  cacheTag(TAGS.posts);
  const rows = await (await postRepo()).find({
    where: { published: true },
    order: { eventDate: "DESC", createdAt: "DESC" },
  });
  return plain(rows);
}

export async function getPost(slug: string): Promise<Post | null> {
  "use cache";
  cacheLife("max");
  cacheTag(TAGS.posts);
  const row = await (await postRepo()).findOneBy({ slug, published: true });
  return row ? plain(row) : null;
}

export async function getTeam(): Promise<TeamMember[]> {
  "use cache";
  cacheLife("max");
  cacheTag(TAGS.team);
  const rows = await (await teamRepo()).find({ where: { published: true }, order: { sortOrder: "ASC" } });
  return plain(rows);
}

export type SiteSettings = {
  contact: {
    email: string;
    phone: string;
    whatsapp: string;
    offices: { city: string; country: string; address: string }[];
    calendly: string;
  };
  social: Partial<Record<"facebook" | "instagram" | "youtube" | "tiktok" | "linkedin", string>>;
  facts: {
    tradingSince: number;
    coffeeSince: number;
    farmHectares: number;
    farmAltitude: string;
    markets: string;
  };
};

const DEFAULT_SETTINGS: SiteSettings = {
  contact: { email: "esetecoffee@gmail.com", phone: "", whatsapp: "", offices: [], calendly: "" },
  social: {},
  facts: { tradingSince: 2004, coffeeSince: 2020, farmHectares: 150, farmAltitude: "1,500–1,700 m", markets: "" },
};

export async function getSettings(): Promise<SiteSettings> {
  "use cache";
  cacheLife("max");
  cacheTag(TAGS.settings);
  // Only the settings keys: page text (copy.*), photos and the logo live in
  // the same table but have their own cached readers.
  const rows = await (await settingRepo()).find({ where: { key: In(Object.keys(DEFAULT_SETTINGS)) } });
  const out: Record<string, unknown> = { ...DEFAULT_SETTINGS };
  for (const r of rows) {
    const base = (DEFAULT_SETTINGS as Record<string, unknown>)[r.key];
    out[r.key] = base && typeof base === "object" ? { ...base, ...(r.value as object) } : r.value;
  }
  return plain(out) as SiteSettings;
}

/** Copyright year. Cached so prerendering never reads the clock per request. */
export async function getYear(): Promise<number> {
  "use cache";
  cacheLife("days");
  return new Date().getFullYear();
}
