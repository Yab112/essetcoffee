import { TAGS } from "@eset/shared/cache-tags";
import { menuItemRepo, menuSectionRepo } from "@api/lib/db";
import type { MenuItem, MenuSection } from "@api/lib/db/menu-entities";

export type MenuSectionWithItems = MenuSection & { items: MenuItem[] };

/**
 * The whole menu in display order. `publicOnly`: only visible sections and
 * items (the guest menu); sold-out items stay in, marked unavailable.
 */
export async function getMenu({ publicOnly = false } = {}): Promise<MenuSectionWithItems[]> {
  const [sections, items] = await Promise.all([
    (await menuSectionRepo()).find({ where: publicOnly ? { visible: true } : {}, order: { sortOrder: "ASC", createdAt: "ASC" } }),
    (await menuItemRepo()).find({ where: publicOnly ? { visible: true } : {}, order: { sortOrder: "ASC", createdAt: "ASC" } }),
  ]);
  const out = sections.map((s) => ({ ...s, items: items.filter((i) => i.sectionId === s.id) }));
  return publicOnly ? out.filter((s) => s.items.length > 0) : out;
}

export const MENU_TAG = TAGS.menu;

/** The guest menu (/menu). The website caches it until the admin saves a change. */
export async function getPublicMenu(): Promise<MenuSectionWithItems[]> {
  return serializeMenu(await getMenu({ publicOnly: true }));
}

/** Plain JSON for client components (dates as strings). */
export const serializeMenu = (menu: MenuSectionWithItems[]) => JSON.parse(JSON.stringify(menu)) as MenuSectionWithItems[];
