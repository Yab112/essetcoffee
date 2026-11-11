import "server-only";
import { op } from "@/lib/api";
import type * as M from "@api/lib/data/menu";

// Reads from the API (api/src/lib/data/menu.ts).
/** Kept for callers: the API already sends plain data. */
export const serializeMenu = <T,>(menu: T): T => menu;
// The admin view of the menu (cost and code only for "Manage the café menu").
export const getMenu = op<typeof M.getStaffMenu>("lib/data/menu#getStaffMenu");
export const getMenuSettings = op<typeof M.getMenuSettings>("lib/data/menu#getMenuSettings");
export const listMenuOrigins = op<typeof M.listMenuOrigins>("lib/data/menu#listMenuOrigins");
export const listOptionGroups = op<typeof M.listOptionGroups>("lib/data/menu#listOptionGroups");
export const getStockBoard = op<typeof M.getStockBoard>("lib/data/menu#getStockBoard");
export type { MenuSectionWithItems, OptionGroupRow, StockBoardSection } from "@api/lib/data/menu";
