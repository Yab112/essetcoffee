"use server";

// Thin wrappers: each action runs in the API (apps/api/src/ops/admin-actions.ts).
import { act } from "@/lib/api";
import type * as M from "@api/ops/admin-actions";

export async function deleteCategory(...a: Parameters<typeof M.deleteCategory>) {
  return act<typeof M.deleteCategory>("ops/admin-actions#deleteCategory", a);
}

export async function saveCategory(...a: Parameters<typeof M.saveCategory>) {
  return act<typeof M.saveCategory>("ops/admin-actions#saveCategory", a);
}

export async function deleteFeedback(...a: Parameters<typeof M.deleteFeedback>) {
  return act<typeof M.deleteFeedback>("ops/admin-actions#deleteFeedback", a);
}

export async function updateFeedback(...a: Parameters<typeof M.updateFeedback>) {
  return act<typeof M.updateFeedback>("ops/admin-actions#updateFeedback", a);
}

export type { FeedbackPatch } from "@api/ops/admin-actions";
