import "server-only";
import { createHash } from "node:crypto";
import { campaignRepo, getDb } from "@/lib/db";
import { EMPTY_STATS, type Campaign, type CampaignStats } from "@/lib/db/email-entities";
import { defaultFrom, deliverMany, mailTransport, type MailMessage } from "@/lib/mail";
import { blocksSchema, type Block } from "./blocks";
import { baseContext, listHeaders, recipientLinks } from "./context";
import { dailyQuota } from "./quota";
import { mergeTags, renderEmail } from "./render";

// The campaign send queue. Rows in email_campaign_sends are the queue:
//
//   start   → one "queued" row per matching active subscriber (insert…select,
//             ON CONFLICT DO NOTHING, so starting twice never doubles up)
//   process → claim up to BATCH rows with FOR UPDATE SKIP LOCKED, render one
//             email per person, send them in one provider call, record the
//             outcome per row. A row whose worker died is taken over after
//             LOCK_TIMEOUT, so a restart or redeploy simply resumes.
//   finish  → no queued rows left: the campaign is "sent".
//   limit   → Gmail's daily limit (see ./quota.ts): a run only claims what
//             today's campaign share allows and stops when it is used up. The
//             rest stays queued; later cron runs carry on, nothing is dropped.
//
// Runs right after a send is approved (in the background of that request)
// and from POST /api/cron/email, which the keep-warm job calls every 10 min.

const BATCH = 100;
const MAX_ATTEMPTS = 3;
const LOCK_TIMEOUT = "10 minutes";

type Audience = Pick<Campaign, "audienceTags" | "audienceMatch" | "audienceLocales">;

function audienceWhere(a: Audience, firstParam: number) {
  const params: unknown[] = [];
  const parts = ["s.status = 'active'"];
  if (a.audienceTags.length) {
    params.push(a.audienceTags);
    parts.push(`s.tags ${a.audienceMatch === "all" ? "@>" : "&&"} $${firstParam + params.length - 1}::varchar[]`);
  }
  if (a.audienceLocales.length) {
    params.push(a.audienceLocales);
    parts.push(`s.locale = ANY($${firstParam + params.length - 1}::varchar[])`);
  }
  return { sql: parts.join(" AND "), params };
}

/** How many active subscribers a campaign would reach right now. */
export async function audienceSize(a: Audience) {
  const w = audienceWhere(a, 1);
  const [row] = await (await getDb()).query(`SELECT count(*)::int AS n FROM email_subscribers s WHERE ${w.sql}`, w.params);
  return (row?.n as number) ?? 0;
}

/** Creates the queued rows for a campaign. Safe to call more than once. */
export async function enqueue(campaign: Campaign) {
  const w = audienceWhere(campaign, 2);
  const db = await getDb();
  await db.query(
    `INSERT INTO email_campaign_sends (campaign_id, subscriber_id, email, status)
     SELECT $1, s.id, s.email, 'queued' FROM email_subscribers s WHERE ${w.sql}
     ON CONFLICT (campaign_id, subscriber_id) DO NOTHING`,
    [campaign.id, ...w.params],
  );
  return refreshStats(campaign.id);
}

export async function refreshStats(campaignId: string): Promise<CampaignStats & { queued: number }> {
  const [r] = await (await getDb()).query(
    `SELECT count(*)::int AS total,
            count(*) FILTER (WHERE status = 'queued')::int AS queued,
            count(*) FILTER (WHERE status = 'sent')::int AS sent,
            count(*) FILTER (WHERE status = 'failed')::int AS failed,
            count(*) FILTER (WHERE status = 'logged')::int AS logged,
            count(opened_at)::int AS opened,
            count(clicked_at)::int AS clicked
       FROM email_campaign_sends WHERE campaign_id = $1`,
    [campaignId],
  );
  const stats: CampaignStats = { ...EMPTY_STATS, total: r.total, sent: r.sent, failed: r.failed, logged: r.logged, opened: r.opened, clicked: r.clicked };
  await (await campaignRepo()).update(campaignId, { stats });
  return { ...stats, queued: r.queued };
}

type Claimed = { id: string; subscriber_id: string; email: string; attempts: number; name: string | null; company: string | null; locale: string; sub_status: string };

async function claim(campaignId: string, limit = BATCH): Promise<Claimed[]> {
  const db = await getDb();
  const [rows] = (await db.query(
    `WITH picked AS (
       SELECT id FROM email_campaign_sends
        WHERE campaign_id = $1 AND status = 'queued'
          AND (locked_at IS NULL OR locked_at < now() - interval '${LOCK_TIMEOUT}')
        ORDER BY id LIMIT $2 FOR UPDATE SKIP LOCKED)
     UPDATE email_campaign_sends cs SET locked_at = now(), attempts = cs.attempts + 1
       FROM picked WHERE cs.id = picked.id
     RETURNING cs.id, cs.subscriber_id, cs.email, cs.attempts`,
    [campaignId, Math.min(limit, BATCH)],
  )) as [{ id: string; subscriber_id: string; email: string; attempts: number }[], number];
  if (!rows.length) return [];
  const subs: { id: string; name: string | null; company: string | null; locale: string; status: string }[] = await db.query(
    `SELECT id, name, company, locale, status FROM email_subscribers WHERE id = ANY($1::uuid[])`,
    [rows.map((r) => r.subscriber_id)],
  );
  const byId = new Map(subs.map((s) => [s.id, s]));
  return rows
    .map((r) => {
      const s = byId.get(r.subscriber_id);
      return { ...r, name: s?.name ?? null, company: s?.company ?? null, locale: s?.locale ?? "en", sub_status: s?.status ?? "gone" };
    })
    .sort((a, b) => a.id.localeCompare(b.id));
}

export function campaignBlocks(c: Pick<Campaign, "blocks">): Block[] {
  const parsed = blocksSchema.safeParse(c.blocks);
  return parsed.success ? parsed.data : [];
}

/** Sends one claimed batch. Returns the reason when the account is on hold (daily limit, sign-in). */
async function processBatch(campaign: Campaign, rows: Claimed[]): Promise<string | null> {
  const db = await getDb();
  const live = rows.filter((r) => r.sub_status === "active");
  const skipped = rows.filter((r) => r.sub_status !== "active");
  if (skipped.length)
    await db.query(`UPDATE email_campaign_sends SET status = 'skipped', locked_at = NULL, error = 'No longer subscribed' WHERE id = ANY($1::uuid[])`, [skipped.map((r) => r.id)]);
  if (!live.length) return null;

  const [ctx, from] = await Promise.all([baseContext(campaign.locale), defaultFrom("marketing")]);
  const blocks = campaignBlocks(campaign);
  const replyTo = process.env.MAIL_REPLY_TO || undefined;
  const msgs: MailMessage[] = live.map((r) => {
    const links = recipientLinks({ locale: campaign.locale, subscriberId: r.subscriber_id, campaignId: campaign.id, sendId: r.id, tracking: campaign.tracking });
    const { html, text } = renderEmail(
      { subject: campaign.subject, preheader: campaign.preheader, blocks },
      { ...ctx, recipient: { name: r.name, company: r.company, email: r.email }, unsubscribeUrl: links.unsubscribePage, wrapLink: links.wrapLink, openPixelUrl: links.openPixelUrl },
    );
    const subject = mergeTags(campaign.subject, { name: r.name, company: r.company, email: r.email });
    return { to: r.email, from, replyTo, subject, html, text, headers: listHeaders(links, campaign.id) };
  });

  const key = createHash("sha256").update(`${campaign.id}:${live.map((r) => r.id).join(",")}`).digest("hex");
  const results = await deliverMany(msgs, { idempotencyKey: key, kind: "campaign" });

  const sent: [string, string][] = [];
  const logged: string[] = [];
  const retry: [string, string][] = [];
  const failed: [string, string][] = [];
  const held: [string, string][] = [];
  results.forEach((res, i) => {
    const r = live[i];
    if (res.status === "sent") sent.push([r.id, res.id ?? ""]);
    else if (res.status === "logged") logged.push(r.id);
    else if (res.hold) held.push([r.id, res.error.slice(0, 500)]);
    else if (res.retryable && r.attempts < MAX_ATTEMPTS) retry.push([r.id, res.error.slice(0, 500)]);
    else failed.push([r.id, res.error.slice(0, 500)]);
  });

  if (sent.length) {
    await db.query(
      `UPDATE email_campaign_sends cs SET status = 'sent', sent_at = now(), locked_at = NULL, error = NULL, provider_id = NULLIF(v.pid, '')
         FROM unnest($1::uuid[], $2::text[]) AS v(id, pid) WHERE cs.id = v.id`,
      [sent.map((s) => s[0]), sent.map((s) => s[1])],
    );
    await db.query(
      `UPDATE email_subscribers SET last_sent_at = now() WHERE id IN (SELECT subscriber_id FROM email_campaign_sends WHERE id = ANY($1::uuid[]))`,
      [sent.map((s) => s[0])],
    );
  }
  if (logged.length) await db.query(`UPDATE email_campaign_sends SET status = 'logged', sent_at = now(), locked_at = NULL WHERE id = ANY($1::uuid[])`, [logged]);
  for (const [list, status] of [
    [retry, "queued"],
    [failed, "failed"],
  ] as const)
    if (list.length)
      await db.query(
        `UPDATE email_campaign_sends cs SET status = '${status}', locked_at = NULL, error = v.err
           FROM unnest($1::uuid[], $2::text[]) AS v(id, err) WHERE cs.id = v.id`,
        [list.map((x) => x[0]), list.map((x) => x[1])],
      );
  // Not this message's fault: back in the queue without using up an attempt.
  if (held.length)
    await db.query(
      `UPDATE email_campaign_sends cs SET status = 'queued', locked_at = NULL, attempts = GREATEST(cs.attempts - 1, 0), error = v.err
         FROM unnest($1::uuid[], $2::text[]) AS v(id, err) WHERE cs.id = v.id`,
      [held.map((x) => x[0]), held.map((x) => x[1])],
    );
  if (held.length) return held[0][1];
  // A provider outage: back off for this run instead of burning attempts.
  if (retry.length === live.length) throw new Error(`Sending failed for the whole batch: ${retry[0][1]}`);
  return null;
}

const worker = globalThis as unknown as { __emailWorker?: Promise<QueueRun> };

export type QueueRun = {
  promoted: number;
  batches: number;
  finished: string[];
  error?: string;
  skipped?: string;
  /** Why sending stopped early with mail still queued (daily limit, Gmail sign-in). */
  paused?: string;
};

/**
 * Works through the queue for up to `budgetMs`. One run per process at a
 * time; a second call while one is running just waits for it.
 */
export function processQueue(budgetMs = 4 * 60 * 1000): Promise<QueueRun> {
  if (!worker.__emailWorker) {
    worker.__emailWorker = run(budgetMs).finally(() => {
      worker.__emailWorker = undefined;
    });
  }
  return worker.__emailWorker;
}

async function run(budgetMs: number): Promise<QueueRun> {
  const out: QueueRun = { promoted: 0, batches: 0, finished: [] };
  if (mailTransport() === "none" && process.env.NODE_ENV === "production") return { ...out, skipped: "Email is not configured." };
  const until = Date.now() + budgetMs;
  const repo = await campaignRepo();
  const db = await getDb();
  try {
    // Scheduled campaigns whose time has come.
    const [due] = (await db.query(
      `UPDATE email_campaigns SET status = 'sending', started_at = COALESCE(started_at, now())
        WHERE status = 'scheduled' AND scheduled_at <= now() RETURNING id`,
    )) as [{ id: string }[], number];
    for (const { id } of due) {
      const c = await repo.findOneBy({ id });
      if (c) await enqueue(c);
    }
    out.promoted = due.length;

    const sending = await repo.find({ where: { status: "sending" }, order: { startedAt: "ASC" } });
    for (const c of sending) {
      while (Date.now() < until && !out.paused) {
        const quota = await dailyQuota();
        if (quota && quota.campaignRemaining <= 0) {
          out.paused = `Daily sending limit reached for campaigns: ${quota.campaign24h + quota.transactional24h} of ${quota.limit} sent in the last 24 hours (${quota.reserve} kept for transactional mail).`;
          break;
        }
        const rows = await claim(c.id, quota?.campaignRemaining ?? BATCH);
        if (!rows.length) break;
        const held = await processBatch(c, rows);
        out.batches++;
        if (held) out.paused = held;
      }
      const stats = await refreshStats(c.id);
      if (stats.queued === 0) {
        const [, changed] = (await db.query(`UPDATE email_campaigns SET status = 'sent', finished_at = now() WHERE id = $1 AND status = 'sending'`, [c.id])) as [unknown, number];
        if (changed) out.finished.push(c.id);
      }
      if (Date.now() >= until || out.paused) break;
    }
    if (out.paused) console.info("[email] queue paused:", out.paused);
  } catch (err) {
    out.error = err instanceof Error ? err.message : String(err);
    console.error("[email] queue run stopped:", out.error);
  }
  return out;
}

/**
 * A plain-words progress line for a campaign that is still sending, e.g.
 * "Sent 450 of 1,200 · the rest continue tomorrow (Gmail daily limit)".
 */
export async function sendingProgress(campaignId: string): Promise<string> {
  const [[r], quota] = await Promise.all([
    (await getDb()).query(
      `SELECT count(*)::int AS total,
              count(*) FILTER (WHERE status IN ('sent', 'logged'))::int AS done,
              count(*) FILTER (WHERE status = 'queued')::int AS queued
         FROM email_campaign_sends WHERE campaign_id = $1`,
      [campaignId],
    ),
    dailyQuota(),
  ]);
  const n = (x: number) => x.toLocaleString("en-US");
  const head = `Sent ${n(r?.done ?? 0)} of ${n(r?.total ?? 0)}`;
  if (quota && r?.queued > 0 && quota.campaignRemaining <= 0) return `${head} · the rest continue tomorrow (Gmail daily limit)`;
  return `${head} · sending in batches; refresh to update. A restart picks up where it stopped.`;
}
