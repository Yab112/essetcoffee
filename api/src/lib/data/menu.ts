import { TAGS } from "@eset/core/cache-tags";
import { cafeNow } from "@eset/core/menu-time";
import { can, requireAnyStaff, requireStaff } from "@api/lib/access/staff";
import { menuItemRepo, menuOptionGroupRepo, menuSectionRepo, originRepo, settingRepo } from "@api/lib/db";
import {
  DEFAULT_MENU_SETTINGS,
  type MenuItem,
  type MenuOptionGroup,
  type MenuSection,
  type MenuSettings,
  type PublicMenuSection,
  type PublicMenuSettings,
} from "@api/lib/db/menu-entities";
import { toPublicMenu, type OriginRef } from "./menu-public";

export type MenuSectionWithItems = MenuSection & { items: MenuItem[] };

const ORDER = { sortOrder: "ASC", createdAt: "ASC" } as const;

/**
 * The whole menu in display order, for the admin. `publicOnly`: only visible
 * sections and items; sold-out items stay in, marked unavailable.
 */
export async function getMenu({ publicOnly = false } = {}): Promise<MenuSectionWithItems[]> {
  const [sections, items] = await Promise.all([
    (await menuSectionRepo()).find({ where: publicOnly ? { visible: true } : {}, order: ORDER }),
    (await menuItemRepo()).find({ where: publicOnly ? { visible: true } : {}, order: ORDER }),
  ]);
  const out = sections.map((s) => ({ ...s, items: items.filter((i) => i.sectionId === s.id) }));
  return publicOnly ? out.filter((s) => s.items.length > 0) : out;
}

/**
 * The menu for the admin. Cost prices and internal codes only go to people
 * who can manage the menu; baristas with "Mark items sold out" don't see them.
 */
export async function getStaffMenu(): Promise<MenuSectionWithItems[]> {
  const staff = await requireStaff("menu.view");
  const menu = await getMenu();
  if (can(staff, "menu.manage")) return menu;
  return menu.map((s) => ({ ...s, items: s.items.map((i) => ({ ...i, code: null, costPrice: null })) }));
}

export const MENU_TAG = TAGS.menu;

async function originRefs(): Promise<OriginRef[]> {
  return (await originRepo()).find({ select: { id: true, slug: true, name: true, published: true }, order: { sortOrder: "ASC" } });
}

/**
 * The guest menu (/menu): visible sections and items that are in season
 * today, with option groups and the coffee region filled in. Staff-only fields
 * (code, cost price) are never included. The website caches it until the
 * admin saves a change, and the API refreshes it when the café's day changes.
 */
export async function getPublicMenu(): Promise<PublicMenuSection[]> {
  const [sections, items, groups, origins] = await Promise.all([
    (await menuSectionRepo()).find({ where: { visible: true }, order: ORDER }),
    (await menuItemRepo()).find({ where: { visible: true }, order: ORDER }),
    (await menuOptionGroupRepo()).find({ order: ORDER }),
    originRefs(),
  ]);
  return toPublicMenu({ sections, items, groups, origins, today: cafeNow().date });
}

async function readSettings(): Promise<MenuSettings> {
  const row = await (await settingRepo()).findOneBy({ key: "menu" });
  return { ...DEFAULT_MENU_SETTINGS, ...((row?.value ?? {}) as Partial<MenuSettings>) };
}

/** The footer note under the guest menu. */
export async function getPublicMenuSettings(): Promise<PublicMenuSettings> {
  const s = await readSettings();
  return { footerNote: s.footerNote || null, footerNoteAm: s.footerNoteAm || null };
}

/** Menu settings for the admin (footer note, daily sold-out reset). */
export async function getMenuSettings(): Promise<MenuSettings> {
  return readSettings();
}

export type OptionGroupRow = MenuOptionGroup & { usedBy: number };

/** The option-group library, with how many items use each group. */
export async function listOptionGroups(): Promise<OptionGroupRow[]> {
  const [groups, items] = await Promise.all([(await menuOptionGroupRepo()).find({ order: ORDER }), (await menuItemRepo()).find({ select: { id: true, optionGroupIds: true } })]);
  return groups.map((g) => ({ ...g, usedBy: items.filter((i) => i.optionGroupIds?.includes(g.id)).length }));
}

/** Coffee regions for the item editor's origin picker. */
export async function listMenuOrigins(): Promise<{ id: string; slug: string; name: string; published: boolean }[]> {
  return (await originRefs()).map((o) => ({ id: o.id, slug: o.slug, name: o.name.en ?? o.slug, published: o.published }));
}

export type StockBoardSection = { id: string; name: string; nameAm: string | null; items: { id: string; name: string; nameAm: string | null; photo: string | null; available: boolean; visible: boolean }[] };

/**
 * The Sold out board: every item with its sold-out switch, nothing else.
 * Needs "Mark items sold out" (or "Manage the café menu").
 */
export async function getStockBoard(): Promise<StockBoardSection[]> {
  await requireAnyStaff("menu.stock", "menu.manage");
  const menu = await getMenu();
  return menu.map((s) => ({
    id: s.id,
    name: s.name,
    nameAm: s.nameAm,
    items: s.items.map((i) => ({ id: i.id, name: i.name, nameAm: i.nameAm, photo: i.photos?.[0] ?? i.photo, available: i.available, visible: i.visible })),
  }));
}

/** Plain JSON for client components (dates as strings). */
export const serializeMenu = (menu: MenuSectionWithItems[]) => JSON.parse(JSON.stringify(menu)) as MenuSectionWithItems[];
