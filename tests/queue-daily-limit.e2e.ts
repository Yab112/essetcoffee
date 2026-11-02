// End-to-end check of the Gmail daily limit in the campaign queue, against a
// running app, a throwaway Postgres and a mock of Google's endpoints that this
// script serves itself. Sends no real email. Never point it at a real database:
// it inserts test subscribers and a campaign.
//
//   docker run -d --rm --name eset-limit-pg -p 127.0.0.1:15432:5432 -e POSTGRES_PASSWORD=pg postgres:16
//   DB=postgres://postgres:pg@127.0.0.1:15432/postgres
//   DATABASE_URL=$DB DATABASE_SSL=false MAIL_DAILY_LIMIT=10 CRON_SECRET=test-cron-secret-0123456789 \
//     GMAIL_CLIENT_ID=x GMAIL_CLIENT_SECRET=x GMAIL_REFRESH_TOKEN=x GMAIL_USER=eset.test@gmail.com \
//     GMAIL_OAUTH_TOKEN_URL=http://127.0.0.1:18930/token GMAIL_API_BASE_URL=http://127.0.0.1:18930 \
//     MAIL_RATE_PER_SECOND=100 pnpm dev -p 3107
//   TEST_DATABASE_URL=$DB APP_URL=http://localhost:3107 CRON_SECRET=test-cron-secret-0123456789 \
//     pnpm exec tsx --require ./tests/setup.cjs tests/queue-daily-limit.e2e.ts
//   docker rm -f eset-limit-pg
import assert from "node:assert/strict";
import { createServer } from "node:http";
import pg from "pg";

const DB = process.env.TEST_DATABASE_URL;
const APP = process.env.APP_URL ?? "http://localhost:3107";
const SECRET = process.env.CRON_SECRET ?? "";
const MOCK_PORT = Number(process.env.MOCK_GMAIL_PORT ?? 18930);
if (!DB || !/127\.0\.0\.1|localhost/.test(DB)) throw new Error("Set TEST_DATABASE_URL to a throwaway local database.");

// The same settings as the app, for the parts this script runs in-process.
Object.assign(process.env, {
  DATABASE_URL: DB,
  DATABASE_SSL: "false",
  MAIL_DAILY_LIMIT: "10",
  GMAIL_CLIENT_ID: "x",
  GMAIL_CLIENT_SECRET: "x",
  GMAIL_REFRESH_TOKEN: "x",
  GMAIL_USER: "eset.test@gmail.com",
  GMAIL_OAUTH_TOKEN_URL: `http://127.0.0.1:${MOCK_PORT}/token`,
  GMAIL_API_BASE_URL: `http://127.0.0.1:${MOCK_PORT}`,
  MAIL_RATE_PER_SECOND: "100",
});

// ---------- Mock Google ----------
let mode: "ok" | "limit" = "ok";
const sentTo: string[] = [];
const mock = createServer((req, res) => {
  let body = "";
  req.on("data", (c) => (body += c));
  req.on("end", () => {
    res.setHeader("Content-Type", "application/json");
    if (req.url === "/token") return res.end(JSON.stringify({ access_token: "tok", expires_in: 3600 }));
    if (req.url?.endsWith("/messages/send")) {
      if (mode === "limit") {
        res.statusCode = 403;
        return res.end(JSON.stringify({ error: { code: 403, message: "Daily user sending limit exceeded." } }));
      }
      const mime = Buffer.from((JSON.parse(body) as { raw: string }).raw, "base64url").toString("utf8");
      sentTo.push(mime.match(/^To: (.+)$/m)?.[1].trim() ?? "?");
      return res.end(JSON.stringify({ id: `m${sentTo.length}` }));
    }
    res.statusCode = 404;
    res.end("{}");
  });
});
const db = new pg.Client({ connectionString: DB });
const q = async <T = Record<string, unknown>>(sql: string, params: unknown[] = []) => (await db.query(sql, params)).rows as T[];

async function cron() {
  const r = await fetch(`${APP}/api/cron/email`, { method: "POST", headers: { Authorization: `Bearer ${SECRET}` } });
  const json = (await r.json()) as { ok: boolean; batches: number; finished: string[]; paused?: string; error?: string };
  console.log("  cron →", JSON.stringify(json));
  return json;
}

const counts = async (id: string) => {
  const rows = await q<{ status: string; n: number }>(`SELECT status, count(*)::int AS n FROM email_campaign_sends WHERE campaign_id = $1 GROUP BY status`, [id]);
  return Object.fromEntries(rows.map((r) => [r.status, r.n])) as Record<string, number>;
};

async function main() {
  await new Promise<void>((r) => mock.listen(MOCK_PORT, "127.0.0.1", r));
  await db.connect();
  // Health also creates the tables (DB_SYNCHRONIZE).
  const health = await (await fetch(`${APP}/api/health`)).json();
  assert.equal((health as { db: string }).db, "up");

  await q(`DELETE FROM email_campaign_sends; DELETE FROM email_campaigns; DELETE FROM email_subscribers; DELETE FROM email_mail_log;`);
  const subs = await q<{ id: string }>(
    `INSERT INTO email_subscribers (email, status, locale, source, confirmed_at)
     SELECT 'buyer' || i || '@example.com', 'active', 'en', 'admin', now() FROM generate_series(1, 15) i RETURNING id`,
  );
  const [c] = await q<{ id: string }>(
    `INSERT INTO email_campaigns (name, subject, blocks, status, started_at, tracking)
     VALUES ('Limit test', 'Hello {{name}}', '[{"type":"text","text":"Hello there"}]', 'sending', now(), false) RETURNING id`,
  );
  await q(`INSERT INTO email_campaign_sends (campaign_id, subscriber_id, email, status) SELECT $1, id, email, 'queued' FROM email_subscribers`, [c.id]);
  assert.equal(subs.length, 15);

  console.log("1. MAIL_DAILY_LIMIT=10 → reserve 1, campaign share 9");
  let run = await cron();
  assert.ok(run.paused && /Daily sending limit/.test(run.paused), "run reports the pause");
  assert.deepEqual(await counts(c.id), { sent: 9, queued: 6 });
  assert.equal(sentTo.length, 9);
  assert.equal((await q<{ status: string }>(`SELECT status FROM email_campaigns WHERE id = $1`, [c.id]))[0].status, "sending");

  const { sendingProgress } = await import("../src/lib/email/queue");
  const progress = await sendingProgress(c.id);
  console.log("  admin shows:", progress);
  assert.equal(progress, "Sent 9 of 15 · the rest continue tomorrow (Gmail daily limit)");

  console.log("2. Another run the same day sends nothing and drops nothing");
  run = await cron();
  assert.equal(run.batches, 0);
  assert.deepEqual(await counts(c.id), { sent: 9, queued: 6 });

  console.log("3. Transactional mail still goes out and is counted");
  const mail = await import("../src/lib/mail");
  const r = await mail.deliver({ to: "owner@example.com", subject: "Password reset", text: "https://example.com/reset" });
  assert.equal(r.status, "sent");
  assert.equal(sentTo.at(-1), "owner@example.com");
  assert.equal((await q<{ n: number }>(`SELECT sum(recipients)::int AS n FROM email_mail_log`))[0].n, 1);

  console.log("4. A day later, with Gmail refusing (limit hit elsewhere): rows stay queued, no attempts used");
  await q(`UPDATE email_campaign_sends SET sent_at = now() - interval '25 hours' WHERE status = 'sent'`);
  await q(`UPDATE email_mail_log SET sent_at = now() - interval '25 hours'`);
  // 3 transactional emails today: beyond the reserve of 1, so the share shrinks to 7.
  await q(`INSERT INTO email_mail_log (recipients) VALUES (1), (1), (1)`);
  const before = await q<{ attempts: number }>(`SELECT attempts FROM email_campaign_sends WHERE status = 'queued' ORDER BY id`);
  mode = "limit";
  run = await cron();
  assert.ok(run.paused && /Gmail 403/.test(run.paused));
  assert.deepEqual(await counts(c.id), { sent: 9, queued: 6 });
  const afterAttempts = await q<{ attempts: number }>(`SELECT attempts FROM email_campaign_sends WHERE status = 'queued' ORDER BY id`);
  assert.deepEqual(afterAttempts, before, "held rows keep their attempt count");

  console.log("5. Gmail accepts again: the rest goes out and the campaign finishes");
  mode = "ok";
  run = await cron();
  assert.deepEqual(await counts(c.id), { sent: 15 });
  assert.deepEqual(run.finished, [c.id]);
  assert.equal((await q<{ status: string }>(`SELECT status FROM email_campaigns WHERE id = $1`, [c.id]))[0].status, "sent");
  const campaignTo = sentTo.filter((t) => t.startsWith("buyer"));
  assert.equal(campaignTo.length, 15);
  assert.equal(new Set(campaignTo).size, 15, "nobody got it twice");

  console.log("6. The share counts transactional beyond the reserve: 10 − 6 today − 3 transactional = 1 left");
  const { dailyQuota } = await import("../src/lib/email/quota");
  const quota = await dailyQuota();
  assert.deepEqual(quota, { limit: 10, reserve: 1, campaign24h: 6, transactional24h: 3, campaignRemaining: 1 });

  console.log("\nAll daily-limit checks passed.");
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await db.end().catch(() => {});
    mock.close();
    process.exit(process.exitCode ?? 0);
  });
