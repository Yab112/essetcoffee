"use server";

// Thin wrappers: each action runs in the API (api/src/ops/menu-actions.ts).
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

export async function duplicateMenuItem(...a: Parameters<typeof M.duplicateMenuItem>) {
  return act<typeof M.duplicateMenuItem>("ops/menu-actions#duplicateMenuItem", a);
}

export async function previewPriceChange(...a: Parameters<typeof M.previewPriceChange>) {
  return act<typeof M.previewPriceChange>("ops/menu-actions#previewPriceChange", a);
}

export async function applyPriceChange(...a: Parameters<typeof M.applyPriceChange>) {
  return act<typeof M.applyPriceChange>("ops/menu-actions#applyPriceChange", a);
}

export async function saveOptionGroup(...a: Parameters<typeof M.saveOptionGroup>) {
  return act<typeof M.saveOptionGroup>("ops/menu-actions#saveOptionGroup", a);
}

export async function deleteOptionGroup(...a: Parameters<typeof M.deleteOptionGroup>) {
  return act<typeof M.deleteOptionGroup>("ops/menu-actions#deleteOptionGroup", a);
}

export async function moveOptionGroup(...a: Parameters<typeof M.moveOptionGroup>) {
  return act<typeof M.moveOptionGroup>("ops/menu-actions#moveOptionGroup", a);
}

export async function saveMenuSettings(...a: Parameters<typeof M.saveMenuSettings>) {
  return act<typeof M.saveMenuSettings>("ops/menu-actions#saveMenuSettings", a);
}
