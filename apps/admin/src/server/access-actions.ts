"use server";

// Thin wrappers: each action runs in the API (apps/api/src/ops/access-actions.ts).
import { act } from "@/lib/api";
import type * as M from "@api/ops/access-actions";

export async function inviteStaff(...a: Parameters<typeof M.inviteStaff>) {
  return act<typeof M.inviteStaff>("ops/access-actions#inviteStaff", a);
}

export async function resendInvite(...a: Parameters<typeof M.resendInvite>) {
  return act<typeof M.resendInvite>("ops/access-actions#resendInvite", a);
}

export async function sendResetLink(...a: Parameters<typeof M.sendResetLink>) {
  return act<typeof M.sendResetLink>("ops/access-actions#sendResetLink", a);
}

export async function setStaffRoles(...a: Parameters<typeof M.setStaffRoles>) {
  return act<typeof M.setStaffRoles>("ops/access-actions#setStaffRoles", a);
}

export async function setStaffStatus(...a: Parameters<typeof M.setStaffStatus>) {
  return act<typeof M.setStaffStatus>("ops/access-actions#setStaffStatus", a);
}

export async function signOutEverywhere(...a: Parameters<typeof M.signOutEverywhere>) {
  return act<typeof M.signOutEverywhere>("ops/access-actions#signOutEverywhere", a);
}

export async function cancelApproval(...a: Parameters<typeof M.cancelApproval>) {
  return act<typeof M.cancelApproval>("ops/access-actions#cancelApproval", a);
}

export async function decideApproval(...a: Parameters<typeof M.decideApproval>) {
  return act<typeof M.decideApproval>("ops/access-actions#decideApproval", a);
}

export async function createRole(...a: Parameters<typeof M.createRole>) {
  return act<typeof M.createRole>("ops/access-actions#createRole", a);
}

export async function deleteRole(...a: Parameters<typeof M.deleteRole>) {
  return act<typeof M.deleteRole>("ops/access-actions#deleteRole", a);
}

export async function updateRole(...a: Parameters<typeof M.updateRole>) {
  return act<typeof M.updateRole>("ops/access-actions#updateRole", a);
}

export type { AccessResult } from "@api/ops/access-actions";
