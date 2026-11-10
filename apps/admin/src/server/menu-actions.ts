"use server";

// Thin wrappers: each action runs in the API (apps/api/src/ops/menu-actions.ts).
import { act } from "@/lib/api";
import type * as M from "@api/ops/menu-actions";

export async function deleteMenuItem(...a: Parameters<typeof M.deleteMenuItem>) {
  return act<typeof M.deleteMenuItem>("ops/menu-actions#deleteMenuItem", a);
}

export async function deleteMenuSection(...a: Parameters<typeof M.deleteMenuSection>) {
  return act<typeof M.deleteMenuSection>("ops/menu-actions#deleteMenuSection", a);
}

export async function moveMenuEntry(...a: Parameters<typeof M.moveMenuEntry>) {
  return act<typeof M.moveMenuEntry>("ops/menu-actions#moveMenuEntry", a);
}

export async function saveMenuItem(...a: Parameters<typeof M.saveMenuItem>) {
  return act<typeof M.saveMenuItem>("ops/menu-actions#saveMenuItem", a);
}

export async function saveMenuSection(...a: Parameters<typeof M.saveMenuSection>) {
  return act<typeof M.saveMenuSection>("ops/menu-actions#saveMenuSection", a);
}

export async function setMenuItemFlag(...a: Parameters<typeof M.setMenuItemFlag>) {
  return act<typeof M.setMenuItemFlag>("ops/menu-actions#setMenuItemFlag", a);
}
