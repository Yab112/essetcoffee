"use server";

// The guest questionnaire. Runs in the API (apps/api/src/ops/feedback-submit.ts).
import { act } from "@/lib/api";
import type * as M from "@api/ops/feedback-submit";

export async function submitFeedback(...a: Parameters<typeof M.submitFeedback>) {
  return act<typeof M.submitFeedback>("ops/feedback-submit#submitFeedback", a);
}
