"use server";

// Thin wrappers: each action runs in the API (apps/api/src/ops/auth-actions.ts).
import { act } from "@/lib/api";
import type * as M from "@api/ops/auth-actions";

export async function changePassword(...a: Parameters<typeof M.changePassword>) {
  return act<typeof M.changePassword>("ops/auth-actions#changePassword", a);
}

export async function acceptInvite(...a: Parameters<typeof M.acceptInvite>) {
  return act<typeof M.acceptInvite>("ops/auth-actions#acceptInvite", a);
}

export async function forgotPassword(...a: Parameters<typeof M.forgotPassword>) {
  return act<typeof M.forgotPassword>("ops/auth-actions#forgotPassword", a);
}

export async function login(...a: Parameters<typeof M.login>) {
  return act<typeof M.login>("ops/auth-actions#login", a);
}

export async function resetPassword(...a: Parameters<typeof M.resetPassword>) {
  return act<typeof M.resetPassword>("ops/auth-actions#resetPassword", a);
}

export async function setupOwner(...a: Parameters<typeof M.setupOwner>) {
  return act<typeof M.setupOwner>("ops/auth-actions#setupOwner", a);
}

export async function logout(...a: Parameters<typeof M.logout>) {
  return act<typeof M.logout>("ops/auth-actions#logout", a);
}

export type { AuthState } from "@api/ops/auth-actions";
