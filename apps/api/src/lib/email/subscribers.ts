import { createHash, randomBytes } from "node:crypto";
import { subscriberRepo } from "@api/lib/db";
import type { Subscriber } from "@api/lib/db/email-entities";
import { getDictionary, fmt } from "@api/lib/i18n";
import { isLocale, type Locale } from "@eset/shared/i18n/config";
import { deliver } from "@api/lib/mail";
import { baseContext, emailBaseUrl } from "@api/lib/email/context";
import { renderEmail } from "@eset/shared/email/render";
import { richFromLegacy } from "@eset/shared/email/rich";

// The list itself: double opt-in sign-up, confirmation and unsubscribe.
// Nobody becomes "active" without clicking the link in the confirmation
// email (or an admin attesting consent on import).

const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");
const CONFIRM_TTL = 7 * 24 * 3600 * 1000;
/** Don't send another confirmation to the same address within this window. */
const RESEND_COOLDOWN = 10 * 60 * 1000;

export const normalizeEmail = (e: string) => e.trim().toLowerCase();

export const normalizeTags = (tags: string[]) =>
  [...new Set(tags.map((t) => t.trim().toLowerCase().replace(/[^a-z0-9-_ ]/g, "").replace(/\s+/g, "-")).filter(Boolean))].slice(0, 20).map((t) => t.slice(0, 40));

export type SignupInput = {
  email: string;
  name?: string | null;
  company?: string | null;
  country?: string | null;
  locale?: string;
  source: "footer" | "inquiry" | "admin";
  tags?: string[];
  consentNote: string;
};

export type SignupResult = { status: "confirmation_sent" | "already_active" | "cooldown"; devLink?: string };

/**
 * Adds (or re-invites) someone and sends the confirmation email. Answers the
 * same way whatever the state, so the form can't be used to look people up.
 */
export async function signup(input: SignupInput): Promise<SignupResult> {
  const repo = await subscriberRepo();
  const email = normalizeEmail(input.email);
  const locale: Locale = isLocale(input.locale) ? input.locale : "en";
  let sub = await repo.findOneBy({ email });

  if (sub?.status === "active") {
    // Fill in details we didn't have, never overwrite.
    const patch: Partial<Subscriber> = {};
    if (!sub.name && input.name) patch.name = input.name;
    if (!sub.company && input.company) patch.company = input.company;
    if (!sub.country && input.country) patch.country = input.country;
    if (input.tags?.length) patch.tags = normalizeTags([...sub.tags, ...input.tags]);
    if (Object.keys(patch).length) await repo.update(sub.id, patch);
    return { status: "already_active" };
  }
  if (sub?.confirmSentAt && Date.now() - new Date(sub.confirmSentAt).getTime() < RESEND_COOLDOWN) return { status: "cooldown" };

  const raw = randomBytes(24).toString("base64url");
  const fields: Partial<Subscriber> = {
    status: "pending",
    locale,
    confirmTokenHash: sha256(raw),
    confirmSentAt: new Date(),
    consentNote: input.consentNote.slice(0, 200),
  };
  if (sub) {
    await repo.update(sub.id, {
      ...fields,
      name: sub.name ?? input.name ?? null,
      company: sub.company ?? input.company ?? null,
      country: sub.country ?? input.country ?? null,
      tags: normalizeTags([...sub.tags, ...(input.tags ?? [])]),
    });
    sub = { ...sub, ...fields };
  } else {
    sub = await repo.save(
      repo.create({
        email,
        name: input.name ?? null,
        company: input.company ?? null,
        country: input.country ?? null,
        source: input.source,
        tags: normalizeTags(input.tags ?? []),
        ...fields,
      }),
    );
  }

  const link = `${emailBaseUrl()}/${locale}/newsletter/confirm?t=${raw}`;
  const sent = await sendConfirmation(sub, link);
  return { status: "confirmation_sent", devLink: sent ? undefined : link };
}

/** The double opt-in email, in the subscriber's language. True when really sent. */
async function sendConfirmation(sub: Pick<Subscriber, "email" | "name" | "locale">, link: string) {
  const locale: Locale = isLocale(sub.locale) ? sub.locale : "en";
  const [t, ctx] = await Promise.all([getDictionary(locale), baseContext(locale)]);
  const e = t.newsletter.email;
  const site = ctx.siteName;
  const { html, text } = renderEmail(
    {
      subject: fmt(e.confirmSubject, { site }),
      preheader: e.confirmPreheader,
      blocks: [
        { type: "heading", text: e.confirmHeading, size: "lg" },
        { type: "text", text: richFromLegacy(fmt(e.confirmBody, { site })) },
        { type: "button", label: e.confirmButton, url: link, style: "solid" },
      ],
    },
    { ...ctx, recipient: { name: sub.name, email: sub.email } },
  );
  const r = await deliver({ to: sub.email, subject: fmt(e.confirmSubject, { site }), html, text });
  return r.status === "sent";
}

/** Confirms a sign-up from the link token. */
export async function confirmByToken(raw: string): Promise<Subscriber | null> {
  if (!/^[\w-]{20,80}$/.test(raw)) return null;
  const repo = await subscriberRepo();
  const sub = await repo.findOneBy({ confirmTokenHash: sha256(raw) });
  if (!sub) return null;
  if (sub.status === "active") return sub;
  if (!sub.confirmSentAt || Date.now() - new Date(sub.confirmSentAt).getTime() > CONFIRM_TTL) return null;
  const patch = { status: "active" as const, confirmedAt: new Date(), unsubscribedAt: null, bouncedAt: null };
  await repo.update(sub.id, patch);
  return { ...sub, ...patch };
}

/** Unsubscribes by id (from a signed link). Idempotent. */
export async function unsubscribeById(id: string): Promise<Subscriber | null> {
  const repo = await subscriberRepo();
  const sub = await repo.findOneBy({ id });
  if (!sub) return null;
  if (sub.status !== "unsubscribed") {
    await repo.update(id, { status: "unsubscribed", unsubscribedAt: new Date(), confirmTokenHash: null });
  }
  return sub;
}

// ---------- Sign-up throttling (per network address, in memory) ----------

const WINDOW = 10 * 60 * 1000;
const LIMIT = 5;
const hits: Map<string, number[]> = ((globalThis as unknown as { __signupHits?: Map<string, number[]> }).__signupHits ??= new Map());

/** True when this address has signed up too often recently. One server process, so memory is enough. */
export function signupThrottled(ip: string | null) {
  const key = ip || "unknown";
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < WINDOW);
  recent.push(now);
  hits.set(key, recent);
  if (hits.size > 5000) for (const [k, v] of hits) if (!v.some((t) => now - t < WINDOW)) hits.delete(k);
  return recent.length > LIMIT;
}
