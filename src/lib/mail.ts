import "server-only";
import { createHash } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import type { Transporter } from "nodemailer";
import { getSiteName } from "@/lib/content/site-name";

// One way to send email, three transports, picked from the environment:
//
//   SMTP   when SMTP_HOST is set (nodemailer, pooled). Needs a paid Render
//          plan: free instances block outbound ports 25/465/587.
//   Resend when RESEND_API_KEY is set (HTTP API, works on the free plan).
//   none   neither: nothing is sent. The message is logged to the console
//          and, outside production, written to .mail-outbox/ so links can be
//          opened while developing. Transactional callers get `false` back and
//          show the link on screen instead (invites, password resets).
//
// Everything is rate limited (MAIL_RATE_PER_SECOND: requests per second for
// Resend, messages per second for SMTP) and retried on 429 / 5xx.

export type MailMessage = {
  to: string | string[];
  subject: string;
  text: string;
  html?: string;
  /** Defaults to MAIL_FROM, with the site name as the display name. */
  from?: string;
  replyTo?: string | string[];
  headers?: Record<string, string>;
};

export type MailResult =
  | { status: "sent"; transport: "smtp" | "resend"; id: string | null }
  | { status: "logged"; transport: "none"; file: string | null }
  | { status: "failed"; transport: Transport; error: string; retryable: boolean };

export type Transport = "smtp" | "resend" | "none";

export function mailTransport(): Transport {
  if (process.env.SMTP_HOST) return "smtp";
  if (process.env.RESEND_API_KEY) return "resend";
  return "none";
}

export const mailConfigured = () => mailTransport() !== "none";

/** "Name <address>" for outgoing mail. MAIL_FROM may be a bare address; the site name is added. */
export async function defaultFrom(kind: "transactional" | "marketing" = "transactional") {
  const raw =
    (kind === "marketing" ? process.env.MARKETING_FROM : undefined) ||
    process.env.MAIL_FROM ||
    process.env.INQUIRY_NOTIFY_FROM ||
    (process.env.SMTP_HOST ? process.env.SMTP_USER : undefined) ||
    "onboarding@resend.dev";
  if (raw.includes("<")) return raw;
  const name = (await getSiteName()).replace(/["<>]/g, "");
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

/**
 * Sends many messages, batched where the transport allows (Resend: 100 per
 * request). `idempotencyKey` makes a retried Resend batch a no-op instead of a
 * duplicate send. Results line up with the input. Never throws.
 */
export async function deliverMany(msgs: MailMessage[], opts: { idempotencyKey?: string } = {}): Promise<MailResult[]> {
  if (!msgs.length) return [];
  const from = await defaultFrom();
  const full = msgs.map((m) => ({ ...m, from: m.from ?? from }));
  const t = mailTransport();
  try {
    if (t === "smtp") return await viaSmtp(full);
    if (t === "resend") return await viaResend(full, opts.idempotencyKey);
    return await Promise.all(full.map(devLog));
  } catch (err) {
    const error = err instanceof Error ? err.message : String(err);
    return full.map(() => ({ status: "failed" as const, transport: t, error, retryable: true }));
  }
}

// ---------- Rate limit ----------

const rate = () => {
  const n = Number(process.env.MAIL_RATE_PER_SECOND);
  return Number.isFinite(n) && n > 0 ? n : mailTransport() === "smtp" ? 5 : 2;
};

const g = globalThis as unknown as { __mailNext?: number; __smtp?: Transporter };

/** Waits for the next free slot. Shared by every send in this process. */
async function throttle() {
  const gap = 1000 / rate();
  const now = Date.now();
  const at = Math.max(now, g.__mailNext ?? 0);
  g.__mailNext = at + gap;
  if (at > now) await sleep(at - now);
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// ---------- Resend ----------

const RESEND_BATCH = 100;

type ResendBody = {
  from: string;
  to: string[];
  subject: string;
  text: string;
  html?: string;
  reply_to?: string[];
  headers?: Record<string, string>;
};

const asList = (v: string | string[] | undefined) => (v == null ? undefined : Array.isArray(v) ? v : [v]);

function resendBody(m: MailMessage & { from: string }): ResendBody {
  return {
    from: m.from,
    to: asList(m.to)!,
    subject: m.subject,
    text: m.text,
    ...(m.html ? { html: m.html } : {}),
    ...(m.replyTo ? { reply_to: asList(m.replyTo) } : {}),
    ...(m.headers && Object.keys(m.headers).length ? { headers: m.headers } : {}),
  };
}

async function viaResend(msgs: (MailMessage & { from: string })[], idempotencyKey?: string): Promise<MailResult[]> {
  const out: MailResult[] = [];
  for (let i = 0; i < msgs.length; i += RESEND_BATCH) {
    const chunk = msgs.slice(i, i + RESEND_BATCH);
    const single = chunk.length === 1;
    const key = idempotencyKey ? sha(`${idempotencyKey}:${i}`) : undefined;
    const res = await resendRequest(single ? "/emails" : "/emails/batch", single ? resendBody(chunk[0]) : chunk.map(resendBody), key);
    if (!res.ok) {
      out.push(...chunk.map(() => ({ status: "failed" as const, transport: "resend" as const, error: res.error, retryable: res.retryable })));
      continue;
    }
    const ids: (string | null)[] = single
      ? [(res.json as { id?: string })?.id ?? null]
      : ((res.json as { data?: { id?: string }[] })?.data ?? []).map((d) => d.id ?? null);
    chunk.forEach((_, j) => out.push({ status: "sent", transport: "resend", id: ids[j] ?? null }));
  }
  return out;
}

async function resendRequest(
  endpoint: string,
  body: unknown,
  idempotencyKey?: string,
): Promise<{ ok: true; json: unknown } | { ok: false; error: string; retryable: boolean }> {
  for (let attempt = 1; ; attempt++) {
    await throttle();
    let res: Response;
    try {
      res = await fetch(`https://api.resend.com${endpoint}`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
          "Content-Type": "application/json",
          ...(idempotencyKey ? { "Idempotency-Key": idempotencyKey } : {}),
        },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(30_000),
      });
    } catch (err) {
      if (attempt < 3) {
        await sleep(1000 * attempt);
        continue;
      }
      return { ok: false, error: `Network error: ${err instanceof Error ? err.message : err}`, retryable: true };
    }
    if (res.ok) return { ok: true, json: await res.json().catch(() => null) };
    const retryable = res.status === 429 || res.status >= 500;
    if (retryable && attempt < 3) {
      const wait = Number(res.headers.get("retry-after"));
      await sleep(Number.isFinite(wait) && wait > 0 ? Math.min(wait, 30) * 1000 : 1000 * attempt);
      continue;
    }
    const detail = await res.text().catch(() => "");
    return { ok: false, error: `Resend ${res.status}: ${detail.slice(0, 300)}`, retryable };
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

async function viaSmtp(msgs: (MailMessage & { from: string })[]): Promise<MailResult[]> {
  const tx = await smtp();
  const out: MailResult[] = [];
  for (const m of msgs) {
    await throttle();
    try {
      const info = await tx.sendMail({ from: m.from, to: m.to, replyTo: m.replyTo, subject: m.subject, text: m.text, html: m.html, headers: m.headers });
      out.push({ status: "sent", transport: "smtp", id: info.messageId ?? null });
    } catch (err) {
      const code = (err as { responseCode?: number }).responseCode ?? 0;
      out.push({ status: "failed", transport: "smtp", error: err instanceof Error ? err.message : String(err), retryable: code === 0 || (code >= 400 && code < 500) });
    }
  }
  return out;
}

// ---------- Development fallback ----------

const OUTBOX = path.join(process.cwd(), ".mail-outbox");

async function devLog(m: MailMessage & { from: string }): Promise<MailResult> {
  const to = asList(m.to)!.join(", ");
  const links = [...m.text.matchAll(/https?:\/\/\S+/g)].map((x) => x[0]).slice(0, 3);
  console.info(`[mail] not configured, not sent → ${to} · “${m.subject}”${links.length ? `\n  ${links.join("\n  ")}` : ""}`);
  if (process.env.NODE_ENV === "production") return { status: "logged", transport: "none", file: null };
  try {
    await mkdir(OUTBOX, { recursive: true });
    const stamp = new Date().toISOString().replace(/[:.]/g, "-");
    const base = path.join(OUTBOX, `${stamp}-${sha(to + m.subject).slice(0, 8)}`);
    const head = `From: ${m.from}\nTo: ${to}\nSubject: ${m.subject}\n${Object.entries(m.headers ?? {}).map(([k, v]) => `${k}: ${v}\n`).join("")}\n`;
    await writeFile(`${base}.txt`, head + m.text);
    if (m.html) await writeFile(`${base}.html`, m.html);
    return { status: "logged", transport: "none", file: m.html ? `${base}.html` : `${base}.txt` };
  } catch {
    return { status: "logged", transport: "none", file: null };
  }
}

const sha = (s: string) => createHash("sha256").update(s).digest("hex");
