"use server";

// Thin wrappers: each action runs in the API (apps/api/src/ops/email-actions.ts).
import { act } from "@/lib/api";
import type * as M from "@api/ops/email-actions";

export async function autosaveCampaign(...a: Parameters<typeof M.autosaveCampaign>) {
  return act<typeof M.autosaveCampaign>("ops/email-actions#autosaveCampaign", a);
}

export async function createEmailGroup(...a: Parameters<typeof M.createEmailGroup>) {
  return act<typeof M.createEmailGroup>("ops/email-actions#createEmailGroup", a);
}

export async function previewAudience(...a: Parameters<typeof M.previewAudience>) {
  return act<typeof M.previewAudience>("ops/email-actions#previewAudience", a);
}

export async function requestCampaignSend(...a: Parameters<typeof M.requestCampaignSend>) {
  return act<typeof M.requestCampaignSend>("ops/email-actions#requestCampaignSend", a);
}

export async function saveEmailTemplate(...a: Parameters<typeof M.saveEmailTemplate>) {
  return act<typeof M.saveEmailTemplate>("ops/email-actions#saveEmailTemplate", a);
}

export async function sendTestCampaign(...a: Parameters<typeof M.sendTestCampaign>) {
  return act<typeof M.sendTestCampaign>("ops/email-actions#sendTestCampaign", a);
}

export async function deleteEmailTemplate(...a: Parameters<typeof M.deleteEmailTemplate>) {
  return act<typeof M.deleteEmailTemplate>("ops/email-actions#deleteEmailTemplate", a);
}

export async function saveCampaign(...a: Parameters<typeof M.saveCampaign>) {
  return act<typeof M.saveCampaign>("ops/email-actions#saveCampaign", a);
}

export async function cancelCampaign(...a: Parameters<typeof M.cancelCampaign>) {
  return act<typeof M.cancelCampaign>("ops/email-actions#cancelCampaign", a);
}

export async function deleteCampaign(...a: Parameters<typeof M.deleteCampaign>) {
  return act<typeof M.deleteCampaign>("ops/email-actions#deleteCampaign", a);
}

export async function duplicateCampaign(...a: Parameters<typeof M.duplicateCampaign>) {
  return act<typeof M.duplicateCampaign>("ops/email-actions#duplicateCampaign", a);
}

export async function runQueueNow(...a: Parameters<typeof M.runQueueNow>) {
  return act<typeof M.runQueueNow>("ops/email-actions#runQueueNow", a);
}

export async function addSubscriber(...a: Parameters<typeof M.addSubscriber>) {
  return act<typeof M.addSubscriber>("ops/email-actions#addSubscriber", a);
}

export async function deleteSubscriber(...a: Parameters<typeof M.deleteSubscriber>) {
  return act<typeof M.deleteSubscriber>("ops/email-actions#deleteSubscriber", a);
}

export async function importSubscriberRows(...a: Parameters<typeof M.importSubscriberRows>) {
  return act<typeof M.importSubscriberRows>("ops/email-actions#importSubscriberRows", a);
}

export async function resendConfirmation(...a: Parameters<typeof M.resendConfirmation>) {
  return act<typeof M.resendConfirmation>("ops/email-actions#resendConfirmation", a);
}

export async function unsubscribeSubscriber(...a: Parameters<typeof M.unsubscribeSubscriber>) {
  return act<typeof M.unsubscribeSubscriber>("ops/email-actions#unsubscribeSubscriber", a);
}

export async function updateSubscriber(...a: Parameters<typeof M.updateSubscriber>) {
  return act<typeof M.updateSubscriber>("ops/email-actions#updateSubscriber", a);
}

export type { CampaignInput, EmailResult } from "@api/ops/email-actions";
