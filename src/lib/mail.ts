import "server-only";
import { createHash } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import type { Transporter } from "nodemailer";
import { getSiteName } from "@/lib/content/site-name";
import { getDb } from "@/lib/db";

// One way to send email, three transports, picked from the environment.
// nodemailer builds the MIME message (html + text, reply-to, List-Unsubscribe
// headers) in every case; only the way it leaves the server differs:
//
//   gmail-api  GMAIL_CLIENT_ID, GMAIL_CLIENT_SECRET, GMAIL_REFRESH_TOKEN and
//              GMAIL_USER set: Gmail's HTTPS API with an OAuth2 refresh token.
//              Works on Render's free plan (no SMTP ports needed).
//   smtp       SMTP_HOST set (e.g. smtp.gmail.com:465 with an App Password),
//              nodemailer, pooled. Needs a paid Render plan: free instances
//              block outbound ports 25/465/587.
//   none       neither: nothing is sent. The message is logged to the console
//              and, outside production, written to .mail-outbox/ so links can
//              be opened while developing. Transactional callers get `false`
//              back and show the link on screen instead (invites, resets).
//
// Everything is rate limited (MAIL_RATE_PER_SECOND) and retried on 429 / 5xx.
// Gmail's daily recipient limit is enforced by the campaign queue
// (src/lib/email/quota.ts); transactional sends are recorded here so they
// count toward it. Setup guide: docs/email-gmail.md.

export type MailMessage = {
  to: string | string[];
  subject: string;
  text: string;
  html?: string;
  /** Defaults to MAIL_FROM, or the Gmail account, with the site name as the display name. */
  from?: string;
  replyTo?: string | string[];
  headers?: Record<string, string>;
};

export type MailResult =
  | { status: "sent"; transport: "gmail-api" | "smtp"; id: string | null }
  | { status: "logged"; transport: "none"; file: string | null }
  | {
      status: "failed";
      transport: Transport;
      error: string;
      retryable: boolean;
      /**
       * The account can't send right now (daily limit reached, sign-in
       * refused). Nothing is wrong with this message: keep it queued without
       * counting an attempt, and stop sending for this run.
       */
      hold?: boolean;
    };

export type Transport = "gmail-api" | "smtp" | "none";

const gmailConfigured = () =>
  !!(process.env.GMAIL_CLIENT_ID && process.env.GMAIL_CLIENT_SECRET && process.env.GMAIL_REFRESH_TOKEN && process.env.GMAIL_USER);

export function mailTransport(): Transport {
  if (gmailConfigured()) return "gmail-api";
  if (process.env.SMTP_HOST) return "smtp";
  return "none";
}

export const mailConfigured = () => mailTransport() !== "none";

/** Human name of the transport, for the admin. */
export function transportLabel(t: Transport = mailTransport()) {
  return t === "gmail-api" ? "Gmail" : t === "smtp" ? `SMTP (${process.env.SMTP_HOST})` : "nothing (not set up)";
}

/** The account mail is sent from: GMAIL_USER, else SMTP_USER. */
export const sendingAccount = () => (gmailConfigured() ? process.env.GMAIL_USER : process.env.SMTP_USER) || "";

/**
 * "Name <address>" for outgoing mail. Gmail rewrites From to the signed-in
 * account unless the address is one of its verified "Send mail as" aliases,
 * so the default is the Gmail account itself. MAIL_FROM / MARKETING_FROM
 * override it (a bare address gets the site name as the display name).
 */
export async function defaultFrom(kind: "transactional" | "marketing" = "transactional") {
  const raw =
    (kind === "marketing" ? process.env.MARKETING_FROM : undefined) ||
    process.env.MAIL_FROM ||
    process.env.INQUIRY_NOTIFY_FROM ||
    sendingAccount() ||
    "noreply@localhost";
  if (raw.includes("<")) return raw;
  const name = (await getSiteName()).replace(/["<>\\]/g, "");
  return `"${name}" <${raw.trim()}>`;
}

/**
 * Plain-text email, kept for the existing callers (invites, password resets).
 * Returns true only when a real transport accepted it.
 */
export async function sendMail(to: string, subject: string, text: string) {
  const r = await deliver({ to, subject, text });
  return r.status === "sent";
}

/** Sends one message. Never throws. */
export async function deliver(msg: MailMessage): Promise<MailResult> {
  return (await deliverMany([msg]))[0];
}

export type DeliverOptions = {
  /** Kept for callers; Gmail has no idempotency keys, the queue's row locks prevent doubles. */
  idempotencyKey?: string;
  /**
   * "campaign" when the caller records each send itself (the campaign queue).
   * Everything else is logged in email_mail_log so it counts toward the daily limit.
   */
  kind?: "campaign" | "transactional";
};

/**
 * Sends many messages, a few at a time within the rate limit. Results line up
 * with the input. Never throws.
 */
export async function deliverMany(msgs: MailMessage[], opts: DeliverOptions = {}): Promise<MailResult[]> {
  if (!msgs.length) return [];
  const from = await defaultFrom();
  const full = msgs.map((m) => ({ ...m, from: m.from ?? from }));
  const t = mailTransport();
  let results: MailResult[] = [];
  try {
    // Once the account is on hold (daily limit, sign-in refused) the rest of
    // this call is handed straight back instead of hitting Google again.
    let held: MailResult | null = null;
    const send = t === "gmail-api" ? viaGmail : viaSmtp;
    if (t !== "none")
      results = await pool(full, t === "gmail-api" ? 3 : 1, async (m) => {
        if (held) return held;
        const r = await send(m);
        if (r.status === "failed" && r.hold) held = r;
        return r;
      });
    else return await Promise.all(full.map(devLog));
  } catch (err) {
    const error = err instanceof Error ? err.message : String(err);
    return full.map(() => ({ status: "failed" as const, transport: t, error, retryable: true }));
  }
  if (opts.kind !== "campaign") await recordTransactional(full.filter((_, i) => results[i].status === "sent"));
  return results;
}

// ---------- MIME (nodemailer) ----------

type Outgoing = MailMessage & { from: string };

/**
 * The full RFC 822 message, built by nodemailer's stream transport (the same
 * composer its SMTP transport uses): multipart/alternative text + html,
 * encoded headers, Message-ID and Date. Nothing is sent.
 */
export async function buildMime(m: Outgoing): Promise<Buffer> {
  if (!g.__composer) {
    const nodemailer = await import("nodemailer");
    g.__composer = nodemailer.createTransport({ streamTransport: true, buffer: true, newline: "windows" });
  }
  const info = await g.__composer!.sendMail({ from: m.from, to: m.to, replyTo: m.replyTo, subject: m.subject, text: m.text, html: m.html, headers: m.headers });
  return info.message as Buffer;
}

// ---------- Rate limit ----------

const rate = () => {
  const n = Number(process.env.MAIL_RATE_PER_SECOND);
  return Number.isFinite(n) && n > 0 ? n : 2;
};

const g = globalThis as unknown as {
  __mailNext?: number;
  __smtp?: Transporter;
  __composer?: Transporter;
  __gmailToken?: { token: string; expiresAt: number };
  __gmailTokenPending?: Promise<string>;
};

/** Waits for the next free slot. Shared by every send in this process. */
async function throttle() {
  const gap = 1000 / rate();
  const now = Date.now();
  const at = Math.max(now, g.__mailNext ?? 0);
  g.__mailNext = at + gap;
  if (at > now) await sleep(at - now);
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

const retryBase = () => {
  const n = Number(process.env.MAIL_RETRY_BASE_MS);
  return Number.isFinite(n) && n >= 0 ? n : 1000;
};

/** Runs `fn` over `items`, at most `n` at once, keeping the order. */
async function pool<T, R>(items: T[], n: number, fn: (x: T) => Promise<R>): Promise<R[]> {
  const out = new Array<R>(items.length);
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(n, items.length) }, async () => {
      while (next < items.length) {
        const i = next++;
        out[i] = await fn(items[i]);
      }
    }),
  );
  return out;
}

const LIMIT_RE = /limit exceeded|sending limit|rate ?limit|quota/i;

// ---------- Gmail API ----------
//
// The token and API addresses can be pointed at a local mock server for the
// tests (GMAIL_OAUTH_TOKEN_URL, GMAIL_API_BASE_URL); production always uses Google.

const isProd = () => process.env.NODE_ENV === "production";
const tokenUrl = () => (!isProd() && process.env.GMAIL_OAUTH_TOKEN_URL) || "https://oauth2.googleapis.com/token";
const gmailBase = () => (!isProd() && process.env.GMAIL_API_BASE_URL) || "https://gmail.googleapis.com";

class GmailAuthError extends Error {}

/** A cached access token, refreshed a minute before it expires. */
async function accessToken(): Promise<string> {
  const cached = g.__gmailToken;
  if (cached && cached.expiresAt - 60_000 > Date.now()) return cached.token;
  if (!g.__gmailTokenPending) {
    g.__gmailTokenPending = fetchToken().finally(() => {
      g.__gmailTokenPending = undefined;
    });
  }
  return g.__gmailTokenPending;
}

async function fetchToken(): Promise<string> {
  for (let attempt = 1; ; attempt++) {
    let res: Response;
    try {
      res = await fetch(tokenUrl(), {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          client_id: process.env.GMAIL_CLIENT_ID ?? "",
          client_secret: process.env.GMAIL_CLIENT_SECRET ?? "",
          refresh_token: process.env.GMAIL_REFRESH_TOKEN ?? "",
          grant_type: "refresh_token",
        }),
        signal: AbortSignal.timeout(15_000),
      });
    } catch (err) {
      if (attempt < 3) {
        await sleep(retryBase() * attempt);
        continue;
      }
      throw new GmailAuthError(`Could not reach Google to sign in: ${err instanceof Error ? err.message : err}`);
    }
    const json = (await res.json().catch(() => null)) as { access_token?: string; expires_in?: number; error?: string; error_description?: string } | null;
    if (res.ok && json?.access_token) {
      g.__gmailToken = { token: json.access_token, expiresAt: Date.now() + (json.expires_in ?? 3600) * 1000 };
      return json.access_token;
    }
    if ((res.status === 429 || res.status >= 500) && attempt < 3) {
      await sleep(retryBase() * 2 ** (attempt - 1));
      continue;
    }
    const why = json?.error === "invalid_grant"
      ? "The Gmail refresh token was refused (expired or revoked). Run `pnpm gmail:token` again and update GMAIL_REFRESH_TOKEN."
      : `${json?.error ?? res.status}${json?.error_description ? `: ${json.error_description}` : ""}`;
    throw new GmailAuthError(`Gmail sign-in failed: ${why}`);
  }
}

const base64url = (b: Buffer) => b.toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

const GMAIL_ATTEMPTS = 4;

async function viaGmail(m: Outgoing): Promise<MailResult> {
  const fail = (error: string, retryable: boolean, hold = false): MailResult => ({ status: "failed", transport: "gmail-api", error, retryable, ...(hold ? { hold } : {}) });
  let raw: string;
  try {
    raw = base64url(await buildMime(m));
  } catch (err) {
    return fail(`Could not build the message: ${err instanceof Error ? err.message : err}`, false);
  }
  let reauthed = false;
  for (let attempt = 1; ; attempt++) {
    let token: string;
    try {
      token = await accessToken();
    } catch (err) {
      return fail(err instanceof Error ? err.message : String(err), true, true);
    }
    await throttle();
    let res: Response;
    try {
      res = await fetch(`${gmailBase()}/gmail/v1/users/me/messages/send`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ raw }),
        signal: AbortSignal.timeout(30_000),
      });
    } catch (err) {
      if (attempt < GMAIL_ATTEMPTS) {
        await sleep(retryBase() * 2 ** (attempt - 1));
        continue;
      }
      return fail(`Network error: ${err instanceof Error ? err.message : err}`, true);
    }
    if (res.ok) {
      const json = (await res.json().catch(() => null)) as { id?: string } | null;
      return { status: "sent", transport: "gmail-api", id: json?.id ?? null };
    }
    const detail = (await res.text().catch(() => "")).slice(0, 300);
    // An access token revoked or expired early: fetch a new one, once.
    if (res.status === 401 && !reauthed) {
      reauthed = true;
      g.__gmailToken = undefined;
      attempt--;
      continue;
    }
    const retryable = res.status === 429 || res.status >= 500;
    if (retryable && attempt < GMAIL_ATTEMPTS) {
      const after = Number(res.headers.get("retry-after"));
      // A Retry-After of minutes or hours is a daily limit: hand back to the queue.
      if (Number.isFinite(after) && after > 30) return fail(`Gmail ${res.status}: ${detail}`, true, true);
      await sleep(Number.isFinite(after) && after > 0 ? after * 1000 : retryBase() * 2 ** (attempt - 1));
      continue;
    }
    const limited = (res.status === 429 || res.status === 403) && LIMIT_RE.test(detail);
    const auth = res.status === 401 || (res.status === 403 && /insufficient|scope|permission/i.test(detail));
    return fail(`Gmail ${res.status}: ${detail}`, retryable || limited || auth, limited || auth);
  }
}

// ---------- SMTP ----------

async function smtp(): Promise<Transporter> {
  if (g.__smtp) return g.__smtp;
  const nodemailer = await import("nodemailer");
  const port = Number(process.env.SMTP_PORT) || 587;
  g.__smtp = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure: process.env.SMTP_SECURE ? process.env.SMTP_SECURE === "true" : port === 465,
    auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS ?? "" } : undefined,
    pool: true,
    maxConnections: 3,
    connectionTimeout: 15_000,
    socketTimeout: 30_000,
  });
  return g.__smtp;
}

async function viaSmtp(m: Outgoing): Promise<MailResult> {
  const tx = await smtp();
  await throttle();
  try {
    // nodemailer's SMTP transport builds the same MIME message as buildMime().
    const info = await tx.sendMail({ from: m.from, to: m.to, replyTo: m.replyTo, subject: m.subject, text: m.text, html: m.html, headers: m.headers });
    return { status: "sent", transport: "smtp", id: info.messageId ?? null };
  } catch (err) {
    const e = err as { responseCode?: number; code?: string; response?: string };
    const code = e.responseCode ?? 0;
    const error = err instanceof Error ? err.message : String(err);
    const hold = e.code === "EAUTH" || LIMIT_RE.test(e.response ?? error);
    return { status: "failed", transport: "smtp", error, retryable: hold || code === 0 || (code >= 400 && code < 500), ...(hold ? { hold } : {}) };
  }
}

// ---------- Daily-limit bookkeeping ----------

const recipientCount = (m: MailMessage) => (Array.isArray(m.to) ? m.to.length : m.to.split(",").filter((s) => s.trim()).length) || 1;

/** Logs accepted transactional mail so it counts toward the daily limit. Best effort. */
async function recordTransactional(sent: MailMessage[]) {
  if (!sent.length) return;
  try {
    const db = await getDb();
    await db.query(`INSERT INTO email_mail_log (recipients) SELECT unnest($1::int[])`, [sent.map(recipientCount)]);
    if (Math.random() < 0.05) await db.query(`DELETE FROM email_mail_log WHERE sent_at < now() - interval '3 days'`);
  } catch (err) {
    console.warn("[mail] could not record a sent email:", err instanceof Error ? err.message : err);
  }
}

// ---------- Development fallback ----------

const OUTBOX = path.join(process.cwd(), ".mail-outbox");

async function devLog(m: Outgoing): Promise<MailResult> {
  const to = (Array.isArray(m.to) ? m.to : [m.to]).join(", ");
  const links = [...m.text.matchAll(/https?:\/\/\S+/g)].map((x) => x[0]).slice(0, 3);
  console.info(`[mail] not configured, not sent → ${to} · “${m.subject}”${links.length ? `\n  ${links.join("\n  ")}` : ""}`);
  if (isProd()) return { status: "logged", transport: "none", file: null };
  try {
    await mkdir(OUTBOX, { recursive: true });
    const stamp = new Date().toISOString().replace(/[:.]/g, "-");
    const base = path.join(OUTBOX, `${stamp}-${sha(to + m.subject).slice(0, 8)}`);
    await writeFile(`${base}.eml`, await buildMime(m));
    if (m.html) await writeFile(`${base}.html`, m.html);
    return { status: "logged", transport: "none", file: m.html ? `${base}.html` : `${base}.eml` };
  } catch {
    return { status: "logged", transport: "none", file: null };
  }
}

const sha = (s: string) => createHash("sha256").update(s).digest("hex");
