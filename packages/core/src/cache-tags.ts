// Names of the website's cached data. The website tags each cached read with
// these; when the admin saves, the API tells the website which tags changed.

export const TAGS = {
  coffees: "coffees",
  origins: "origins",
  posts: "posts",
  team: "team",
  settings: "settings",
  copy: "copy",
  media: "media",
  brand: "brand",
  menu: "menu",
  locations: "locations",
} as const;

export type CacheTag = (typeof TAGS)[keyof typeof TAGS];

export const ALL_TAGS = Object.values(TAGS) as CacheTag[];
