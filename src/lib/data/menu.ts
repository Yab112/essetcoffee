import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { menuItemRepo, menuSectionRepo } from "@/lib/db";
import type { MenuItem, MenuSection } from "@/lib/db/menu-entities";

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

export const MENU_TAG = "menu";

/** The guest menu (/menu): cached until the admin saves a change (updateTag). */
export async function getPublicMenu(): Promise<MenuSectionWithItems[]> {
  "use cache";
  cacheLife("max");
  cacheTag(MENU_TAG);
  return serializeMenu(await getMenu({ publicOnly: true }));
}

/** Plain JSON for client components (dates as strings). */
export const serializeMenu = (menu: MenuSectionWithItems[]) => JSON.parse(JSON.stringify(menu)) as MenuSectionWithItems[];
