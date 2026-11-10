import { timingSafeEqual } from "node:crypto";
import helmet from "@fastify/helmet";
import rateLimit from "@fastify/rate-limit";
import Fastify, { type FastifyRequest } from "fastify";
import { newCtx } from "@api/core/context";
import { getDb } from "@api/lib/db";
import { unsubscribeById } from "@api/lib/email/subscribers";
import { processQueue } from "@api/lib/email/queue";
import { readClickToken, readOpenToken, readUnsubscribeToken } from "@api/lib/email/tokens";
import { dispatch } from "@api/rpc/dispatch";

// The Eset Coffee API. The website and the admin call it server to server;
// browsers only ever reach the email links (open pixel, click redirect,
// one-click unsubscribe) and the health check.
//
//   POST /v1/rpc/:op     every read and action (x-internal-key required)
//   POST /v1/cron/email  run the campaign queue now (Bearer CRON_SECRET)
//   GET  /health         database check for Render
//   GET  /email/o|c      open pixel, click redirect
//   POST /email/unsubscribe  RFC 8058 one-click unsubscribe

const same = (a: string, b: string) => {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
};

const internalKey = () => {
  const k = process.env.INTERNAL_API_KEY;
  if (!k || k.length < 32) throw new Error("INTERNAL_API_KEY must be at least 32 characters.");
  return k;
};

/** True when the call comes from our own website or admin server. */
const fromOurServers = (req: FastifyRequest) => same(String(req.headers["x-internal-key"] ?? ""), internalKey());

/** The end user's address: forwarded by our servers, otherwise the caller itself. */
const clientIp = (req: FastifyRequest) => (fromOurServers(req) && typeof req.headers["x-client-ip"] === "string" ? req.headers["x-client-ip"] : req.ip);

const siteUrl = () => (process.env.SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");

export async function buildServer() {
  internalKey(); // fail at start-up, not on the first request

  const app = Fastify({
    logger: { level: process.env.LOG_LEVEL ?? (process.env.NODE_ENV === "production" ? "info" : "warn") },
    trustProxy: true, // Render's load balancer sets x-forwarded-for
    bodyLimit: 10 * 1024 * 1024, // subscriber imports send a few thousand rows
  });

  await app.register(helmet, { contentSecurityPolicy: false, crossOriginResourcePolicy: { policy: "cross-origin" } });
  await app.register(rateLimit, {
    global: true,
    max: 600,
    timeWindow: "1 minute",
    keyGenerator: (req) => clientIp(req),
  });

  // ---------- RPC ----------
  app.post<{ Params: { op: string }; Body: { args?: unknown } }>(
    "/v1/rpc/:op",
    { config: { rateLimit: { max: 600, timeWindow: "1 minute" } } },
    async (req, reply) => {
      if (!fromOurServers(req)) return reply.code(401).send({ error: { status: 401, code: "no_key", message: "Missing or wrong internal key." } });
      const auth = String(req.headers.authorization ?? "");
      const { status, body } = await dispatch(decodeURIComponent(req.params.op), req.body?.args ?? [], newCtx({
        token: auth.startsWith("Bearer ") ? auth.slice(7) : null,
        ip: clientIp(req) || null,
        userAgent: typeof req.headers["x-client-ua"] === "string" ? req.headers["x-client-ua"] : null,
        origin: typeof req.headers["x-admin-origin"] === "string" ? req.headers["x-admin-origin"] : null,
      }));
      return reply.code(status).header("cache-control", "no-store").send(body);
    },
  );

  // ---------- health ----------
  const health = async (_: FastifyRequest, reply: import("fastify").FastifyReply) => {
    const started = Date.now();
    try {
      const ds = await withTimeout(getDb(), 4000);
      await withTimeout(ds.query("select 1"), 4000);
      return reply.header("cache-control", "no-store").send({ ok: true, db: "up", ms: Date.now() - started, uptime: Math.round(process.uptime()) });
    } catch (err) {
      req_log(app, "[health] database check failed", err);
      return reply.code(503).header("cache-control", "no-store").send({ ok: false, db: "down", ms: Date.now() - started, uptime: Math.round(process.uptime()) });
    }
  };
  app.get("/health", health);

  // ---------- cron ----------
  const cron = async (req: FastifyRequest<{ Querystring: { secret?: string } }>, reply: import("fastify").FastifyReply) => {
    const secret = process.env.CRON_SECRET;
    const given = String(req.headers.authorization ?? "").replace(/^Bearer\s+/i, "") || req.query.secret || "";
    if (!secret || secret.length < 16 || !same(given, secret)) return reply.code(401).send({ ok: false, error: "unauthorized" });
    const run = await processQueue(4 * 60 * 1000);
    return reply.code(run.error ? 500 : 200).header("cache-control", "no-store").send({ ok: !run.error, ...run });
  };
  app.post("/v1/cron/email", cron);
  app.get("/v1/cron/email", cron);

  // ---------- email links ----------
  // Open pixel: only the first open time is stored (no IP, device or place).
  const GIF = Buffer.from("R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7", "base64");
  app.get<{ Querystring: { t?: string } }>("/email/o", async (req, reply) => {
    const id = readOpenToken(req.query.t ?? null);
    if (id) {
      try {
        await (await getDb()).query(`UPDATE email_campaign_sends SET opened_at = now() WHERE id = $1 AND opened_at IS NULL`, [id]);
      } catch (e) {
        req_log(app, "[email] open tracking failed", e);
      }
    }
    return reply.header("content-type", "image/gif").header("cache-control", "no-store, max-age=0").send(GIF);
  });

  // Click redirect: the token is signed over the send AND the address, so it only ever goes to a link from the email.
  app.get<{ Querystring: { t?: string } }>("/email/c", async (req, reply) => {
    const c = readClickToken(req.query.t ?? null);
    if (!c) return reply.code(400).send("Invalid link");
    try {
      await (await getDb()).query(
        `UPDATE email_campaign_sends SET clicked_at = COALESCE(clicked_at, now()), opened_at = COALESCE(opened_at, now()) WHERE id = $1`,
        [c.sendId],
      );
    } catch (e) {
      req_log(app, "[email] click tracking failed", e);
    }
    return reply.redirect(c.url, 302);
  });

  // RFC 8058 one-click unsubscribe (mail clients POST here); a plain GET goes to the page with the button.
  app.post<{ Querystring: { t?: string } }>("/email/unsubscribe", async (req, reply) => {
    const token = readUnsubscribeToken(req.query.t ?? null);
    if (!token) return reply.code(400).send("Invalid link");
    try {
      await unsubscribeById(token.subscriberId);
    } catch (e) {
      req_log(app, "[email] one-click unsubscribe failed", e);
      return reply.code(503).send("Try again later");
    }
    return reply.header("cache-control", "no-store").send("Unsubscribed");
  });
  app.get<{ Querystring: { t?: string } }>("/email/unsubscribe", async (req, reply) =>
    reply.redirect(`${siteUrl()}/en/newsletter/unsubscribe?t=${encodeURIComponent(req.query.t ?? "")}`, 303),
  );

  // Mail clients send the one-click POST as a form; accept any body.
  app.addContentTypeParser("application/x-www-form-urlencoded", { parseAs: "string" }, (_req, body, done) => done(null, body));

  return app;
}

function req_log(app: { log: { error: (o: unknown, m: string) => void } }, msg: string, err: unknown) {
  app.log.error({ err: err instanceof Error ? err.message : err }, msg);
}

function withTimeout<T>(p: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const t = setTimeout(() => reject(new Error(`timed out after ${ms} ms`)), ms);
    p.then(
      (v) => (clearTimeout(t), resolve(v)),
      (e) => (clearTimeout(t), reject(e)),
    );
  });
}
