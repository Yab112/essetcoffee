"use server";

// Buyer requests (samples, price offer, question, call). Runs in the API (apps/api/src/ops/inquiry-submit.ts).
import { act } from "@/lib/api";
import type * as M from "@api/ops/inquiry-submit";

export type { InquiryState } from "@api/ops/inquiry-submit";

export async function submitInquiry(...a: Parameters<typeof M.submitInquiry>) {
  return act<typeof M.submitInquiry>("ops/inquiry-submit#submitInquiry", a);
}
