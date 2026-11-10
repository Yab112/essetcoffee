"use server";

// Thin wrappers: each action runs in the API (apps/api/src/ops/location-actions.ts).
import { act } from "@/lib/api";
import type * as M from "@api/ops/location-actions";

export async function deleteLocation(...a: Parameters<typeof M.deleteLocation>) {
  return act<typeof M.deleteLocation>("ops/location-actions#deleteLocation", a);
}

export async function moveLocation(...a: Parameters<typeof M.moveLocation>) {
  return act<typeof M.moveLocation>("ops/location-actions#moveLocation", a);
}

export async function saveArea(...a: Parameters<typeof M.saveArea>) {
  return act<typeof M.saveArea>("ops/location-actions#saveArea", a);
}

export async function saveBranch(...a: Parameters<typeof M.saveBranch>) {
  return act<typeof M.saveBranch>("ops/location-actions#saveBranch", a);
}

export async function saveTable(...a: Parameters<typeof M.saveTable>) {
  return act<typeof M.saveTable>("ops/location-actions#saveTable", a);
}

export async function setLocationActive(...a: Parameters<typeof M.setLocationActive>) {
  return act<typeof M.setLocationActive>("ops/location-actions#setLocationActive", a);
}
