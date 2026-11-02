"use server";

import { headers } from "next/headers";
import { z } from "zod";
import { confirmByToken, signup, signupThrottled, unsubscribeById } from "@/lib/email/subscribers";
import { readUnsubscribeToken } from "@/lib/email/tokens";
import { LOCALES } from "@/lib/i18n/config";

// Public newsletter actions: the footer sign-up, and the buttons on the
// confirm and unsubscribe pages. Nothing here reveals whether an address is
// already on the list.

export type SignupState = { ok?: boolean; error?: "invalid" | "server"; email?: string; devLink?: string } | undefined;

const signupSchema = z.object({
  email: z.email().max(200),
  locale: z.enum(LOCALES).default("en"),
  // Honeypot: hidden from people, bots fill it in.
  website: z.string().max(500).optional(),
});

async function clientIp() {
  const h = await headers();
  return (h.get("x-forwarded-for")?.split(",")[0] ?? h.get("x-real-ip") ?? "").trim().slice(0, 64) || null;
}

export async function subscribeNewsletter(_: SignupState, form: FormData): Promise<SignupState> {
  const raw = { email: String(form.get("email") ?? "").trim(), locale: String(form.get("locale") ?? "en"), website: String(form.get("website") ?? "") };
  const parsed = signupSchema.safeParse(raw);
  if (!parsed.success) return { error: "invalid", email: raw.email };
  // Bots and floods get the same friendly answer, and nothing is sent.
  if (parsed.data.website || signupThrottled(await clientIp())) return { ok: true };
  try {
    const r = await signup({ email: parsed.data.email, locale: parsed.data.locale, source: "footer", consentNote: "Website footer form" });
    // In development without email set up, show the link so the flow can be tested.
    const devLink = process.env.NODE_ENV !== "production" ? r.devLink : undefined;
    return { ok: true, devLink };
  } catch (e) {
    console.error("[newsletter] sign-up failed", e);
    return { error: "server", email: raw.email };
  }
}

export type TokenState = { ok?: boolean; invalid?: boolean } | undefined;

export async function confirmSubscription(_: TokenState, form: FormData): Promise<TokenState> {
  try {
    const sub = await confirmByToken(String(form.get("t") ?? ""));
    return sub ? { ok: true } : { invalid: true };
  } catch (e) {
    console.error("[newsletter] confirm failed", e);
    return { invalid: true };
  }
}

export async function unsubscribeNewsletter(_: TokenState, form: FormData): Promise<TokenState> {
  const token = readUnsubscribeToken(String(form.get("t") ?? ""));
  if (!token) return { invalid: true };
  try {
    await unsubscribeById(token.subscriberId);
    return { ok: true };
  } catch (e) {
    console.error("[newsletter] unsubscribe failed", e);
    return { invalid: true };
  }
}
