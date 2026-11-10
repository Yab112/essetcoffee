"use server";

// Newsletter sign-up, confirm and unsubscribe. Runs in the API (apps/api/src/ops/newsletter-actions.ts).
import { act } from "@/lib/api";
import type * as M from "@api/ops/newsletter-actions";

export type { SignupState, TokenState } from "@api/ops/newsletter-actions";

export async function subscribeNewsletter(...a: Parameters<typeof M.subscribeNewsletter>) {
  return act<typeof M.subscribeNewsletter>("ops/newsletter-actions#subscribeNewsletter", a);
}

export async function confirmSubscription(...a: Parameters<typeof M.confirmSubscription>) {
  return act<typeof M.confirmSubscription>("ops/newsletter-actions#confirmSubscription", a);
}

export async function unsubscribeNewsletter(...a: Parameters<typeof M.unsubscribeNewsletter>) {
  return act<typeof M.unsubscribeNewsletter>("ops/newsletter-actions#unsubscribeNewsletter", a);
}
