"use server";

// Thin wrappers: each action runs in the API (apps/api/src/ops/site-content-actions.ts).
import { act } from "@/lib/api";
import type * as M from "@api/ops/site-content-actions";

export async function saveBrand(...a: Parameters<typeof M.saveBrand>) {
  return act<typeof M.saveBrand>("ops/site-content-actions#saveBrand", a);
}

export async function saveCopy(...a: Parameters<typeof M.saveCopy>) {
  return act<typeof M.saveCopy>("ops/site-content-actions#saveCopy", a);
}

export async function saveMedia(...a: Parameters<typeof M.saveMedia>) {
  return act<typeof M.saveMedia>("ops/site-content-actions#saveMedia", a);
}
