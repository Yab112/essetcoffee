import type { MetadataRoute } from "next";
import { getCoffees, getOrigins, getPosts } from "@/lib/data/site";
import { LOCALE_META, LOCALES } from "@eset/shared/i18n/config";
import { href, SITE_URL } from "@eset/shared/i18n/paths";

// Every public page in every language, with hreflang alternates.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [coffees, origins, posts] = await Promise.all([getCoffees(), getOrigins(), getPosts()]);
  const paths: { path: string; priority: number; lastModified?: string }[] = [
    { path: "/", priority: 1 },
    { path: "/coffees", priority: 0.9 },
    { path: "/origins", priority: 0.8 },
    { path: "/quality", priority: 0.7 },
    { path: "/export", priority: 0.7 },
    { path: "/about", priority: 0.6 },
    { path: "/journal", priority: 0.5 },
    { path: "/contact", priority: 0.6 },
    { path: "/meeting", priority: 0.6 },
    ...coffees.map((c) => ({ path: `/coffees/${c.slug}`, priority: 0.8, lastModified: String(c.updatedAt) })),
    ...origins.map((o) => ({ path: `/origins/${o.slug}`, priority: 0.6, lastModified: String(o.updatedAt) })),
    ...posts.map((p) => ({ path: `/journal/${p.slug}`, priority: 0.4, lastModified: String(p.updatedAt) })),
  ];
  return paths.flatMap(({ path, priority, lastModified }) =>
    LOCALES.map((l) => ({
      url: `${SITE_URL}${href(l, path)}`,
      lastModified: lastModified ? new Date(lastModified) : undefined,
      priority: l === "en" ? priority : priority * 0.9,
      alternates: {
        languages: Object.fromEntries(LOCALES.map((x) => [LOCALE_META[x].htmlLang, `${SITE_URL}${href(x, path)}`])),
      },
    })),
  );
}
