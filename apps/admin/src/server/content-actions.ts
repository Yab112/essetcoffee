"use server";

// Thin wrappers: each action runs in the API (apps/api/src/ops/content-actions.ts).
import { act } from "@/lib/api";
import type * as M from "@api/ops/content-actions";

export async function uploadsEnabled(...a: Parameters<typeof M.uploadsEnabled>) {
  return act<typeof M.uploadsEnabled>("ops/content-actions#uploadsEnabled", a);
}

export async function deleteCoffee(...a: Parameters<typeof M.deleteCoffee>) {
  return act<typeof M.deleteCoffee>("ops/content-actions#deleteCoffee", a);
}

export async function saveCoffee(...a: Parameters<typeof M.saveCoffee>) {
  return act<typeof M.saveCoffee>("ops/content-actions#saveCoffee", a);
}

export async function setCoffeeFlags(...a: Parameters<typeof M.setCoffeeFlags>) {
  return act<typeof M.setCoffeeFlags>("ops/content-actions#setCoffeeFlags", a);
}

export async function deleteInquiry(...a: Parameters<typeof M.deleteInquiry>) {
  return act<typeof M.deleteInquiry>("ops/content-actions#deleteInquiry", a);
}

export async function updateInquiry(...a: Parameters<typeof M.updateInquiry>) {
  return act<typeof M.updateInquiry>("ops/content-actions#updateInquiry", a);
}

export async function resendInquiryReply(...a: Parameters<typeof M.resendInquiryReply>) {
  return act<typeof M.resendInquiryReply>("ops/content-actions#resendInquiryReply", a);
}

export async function deleteOrigin(...a: Parameters<typeof M.deleteOrigin>) {
  return act<typeof M.deleteOrigin>("ops/content-actions#deleteOrigin", a);
}

export async function saveOrigin(...a: Parameters<typeof M.saveOrigin>) {
  return act<typeof M.saveOrigin>("ops/content-actions#saveOrigin", a);
}

export async function deletePost(...a: Parameters<typeof M.deletePost>) {
  return act<typeof M.deletePost>("ops/content-actions#deletePost", a);
}

export async function savePost(...a: Parameters<typeof M.savePost>) {
  return act<typeof M.savePost>("ops/content-actions#savePost", a);
}

export async function saveSettings(...a: Parameters<typeof M.saveSettings>) {
  return act<typeof M.saveSettings>("ops/content-actions#saveSettings", a);
}

export async function deleteTeamMember(...a: Parameters<typeof M.deleteTeamMember>) {
  return act<typeof M.deleteTeamMember>("ops/content-actions#deleteTeamMember", a);
}

export async function saveTeamMember(...a: Parameters<typeof M.saveTeamMember>) {
  return act<typeof M.saveTeamMember>("ops/content-actions#saveTeamMember", a);
}

export async function signUpload(...a: Parameters<typeof M.signUpload>) {
  return act<typeof M.signUpload>("ops/content-actions#signUpload", a);
}

export type { ActionResult, SaveState } from "@api/ops/content-actions";
