import "server-only";
import { op } from "@/lib/api";
import type * as M from "@api/lib/data/menu";

// Reads from the API (apps/api/src/lib/data/menu.ts).
/** Kept for callers: the API already sends plain data. */
export const serializeMenu = <T,>(menu: T): T => menu;
export const getMenu = op<typeof M.getMenu>("lib/data/menu#getMenu");
export type { MenuSectionWithItems } from "@api/lib/data/menu";
