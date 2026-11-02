// The Gmail API transport against a local mock of Google's token and send
// endpoints. No network, no Google account, no real email.
//
//   pnpm test:mail
import assert from "node:assert/strict";
import { createServer, type IncomingMessage, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { after, before, beforeEach, describe, it } from "node:test";

type Reply = { status: number; body?: unknown; headers?: Record<string, string> };
type Hit = { path: string; headers: IncomingMessage["headers"]; body: string; at: number };

const hits: Hit[] = [];
let tokenReplies: Reply[] = [];
let sendReplies: Reply[] = [];
let tokenCounter = 0;
let server: Server;

const read = (req: IncomingMessage) =>
  new Promise<string>((resolve) => {
    let b = "";
    req.on("data", (c) => (b += c));
    req.on("end", () => resolve(b));
  });

before(async () => {
  server = createServer(async (req, res) => {
    const body = await read(req);
    hits.push({ path: req.url ?? "", headers: req.headers, body, at: Date.now() });
    let reply: Reply;
    if (req.url === "/token") reply = tokenReplies.shift() ?? { status: 200, body: { access_token: `tok-${++tokenCounter}`, expires_in: 3600, token_type: "Bearer" } };
    else if (req.url === "/gmail/v1/users/me/messages/send") reply = sendReplies.shift() ?? { status: 200, body: { id: `msg-${hits.length}`, threadId: "t" } };
    else reply = { status: 404, body: { error: "not found" } };
    res.writeHead(reply.status, { "Content-Type": "application/json", ...reply.headers });
    res.end(typeof reply.body === "string" ? reply.body : JSON.stringify(reply.body ?? {}));
  });
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  Object.assign(process.env, {
    GMAIL_CLIENT_ID: "test-client.apps.googleusercontent.com",
    GMAIL_CLIENT_SECRET: "test-secret",
    GMAIL_REFRESH_TOKEN: "test-refresh",
    GMAIL_USER: "eset.test@gmail.com",
    GMAIL_OAUTH_TOKEN_URL: `${base}/token`,
    GMAIL_API_BASE_URL: base,
    MAIL_RATE_PER_SECOND: "1000",
    MAIL_RETRY_BASE_MS: "40",
  });
  delete process.env.MAIL_FROM;
  delete process.env.MARKETING_FROM;
  delete process.env.INQUIRY_NOTIFY_FROM;
  delete process.env.DATABASE_URL;
});

after(() => server.close());

beforeEach(() => {
  hits.length = 0;
  tokenReplies = [];
  sendReplies = [];
  (globalThis as { __gmailToken?: unknown }).__gmailToken = undefined;
});

const mail = () => import("../src/lib/mail");
const sends = () => hits.filter((h) => h.path.endsWith("/messages/send"));
const tokens = () => hits.filter((h) => h.path === "/token");

const decodeRaw = (h: Hit) => {
  const { raw } = JSON.parse(h.body) as { raw: string };
  assert.match(raw, /^[A-Za-z0-9_-]+$/, "raw must be base64url without padding");
  return Buffer.from(raw.replace(/-/g, "+").replace(/_/g, "/"), "base64").toString("utf8");
};

const campaignMsg = {
  to: "buyer@example.com",
  from: '"Eset Coffee" <eset.test@gmail.com>',
  replyTo: "sales@example.com",
  subject: "New lots: Guji natural ☕",
  text: "Plain part. https://example.com/x",
  html: "<p>HTML <b>part</b></p>",
  headers: {
    "List-Unsubscribe": "<https://example.com/u/abc>, <mailto:unsub@example.com?subject=unsubscribe>",
    "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
  },
};

describe("gmail-api transport", () => {
  it("is picked when the four GMAIL_* settings are set, before SMTP", async () => {
    const m = await mail();
    process.env.SMTP_HOST = "smtp.example.com";
    assert.equal(m.mailTransport(), "gmail-api");
    delete process.env.SMTP_HOST;
    const saved = process.env.GMAIL_REFRESH_TOKEN;
    delete process.env.GMAIL_REFRESH_TOKEN;
    assert.equal(m.mailTransport(), "none");
    process.env.GMAIL_REFRESH_TOKEN = saved;
  });

  it("sends From the Gmail account by default; MAIL_FROM / MARKETING_FROM override", async () => {
    const m = await mail();
    assert.match(await m.defaultFrom(), /^".+" <eset\.test@gmail\.com>$/);
    process.env.MAIL_FROM = "hello@esetcoffee.com";
    process.env.MARKETING_FROM = "News <news@esetcoffee.com>";
    assert.match(await m.defaultFrom(), /<hello@esetcoffee\.com>$/);
    assert.equal(await m.defaultFrom("marketing"), "News <news@esetcoffee.com>");
    delete process.env.MAIL_FROM;
    delete process.env.MARKETING_FROM;
  });

  it("caches the access token until shortly before it expires", async () => {
    const m = await mail();
    const r1 = await m.deliver(campaignMsg);
    const r2 = await m.deliver(campaignMsg);
    const many = await m.deliverMany([campaignMsg, campaignMsg, campaignMsg], { kind: "campaign" });
    assert.equal(r1.status, "sent");
    assert.equal(r2.status, "sent");
    assert.deepEqual(many.map((r) => r.status), ["sent", "sent", "sent"]);
    assert.equal(tokens().length, 1, "one token request for five sends");
    assert.equal(sends().length, 5);
    for (const s of sends()) assert.equal(s.headers.authorization, `Bearer tok-${tokenCounter}`);
    const form = new URLSearchParams(tokens()[0].body);
    assert.equal(form.get("grant_type"), "refresh_token");
    assert.equal(form.get("refresh_token"), "test-refresh");
    assert.equal(form.get("client_id"), "test-client.apps.googleusercontent.com");
    assert.equal(r1.status === "sent" && r1.transport, "gmail-api");
    assert.ok(r1.status === "sent" && r1.id?.startsWith("msg-"));
  });

  it("fetches a new token when the cached one is about to expire", async () => {
    const m = await mail();
    tokenReplies = [{ status: 200, body: { access_token: "short", expires_in: 30 } }];
    await m.deliver(campaignMsg);
    await m.deliver(campaignMsg);
    assert.equal(tokens().length, 2);
    assert.equal(sends()[0].headers.authorization, "Bearer short");
    assert.notEqual(sends()[1].headers.authorization, "Bearer short");
  });

  it("sends a valid MIME message with both parts and the List-Unsubscribe headers", async () => {
    const m = await mail();
    await m.deliver(campaignMsg);
    const mime = decodeRaw(sends()[0]);
    // Unfold continuation lines (RFC 5322 §2.2.3) before matching headers.
    const head = mime.split(/\r\n\r\n/)[0].replace(/\r\n[ \t]+/g, " ");
    assert.match(head, /^From: "?Eset Coffee"? <eset\.test@gmail\.com>$/m);
    assert.match(head, /^To: buyer@example\.com$/m);
    assert.match(head, /^Reply-To: sales@example\.com$/m);
    assert.match(head, /^Subject: =\?UTF-8\?/m, "non-ASCII subject is encoded");
    assert.match(head, /^Message-ID: <.+>$/m);
    assert.match(head, /^MIME-Version: 1\.0$/m);
    assert.match(head, /^List-Unsubscribe: <https:\/\/example\.com\/u\/abc>, <mailto:unsub@example\.com\?subject=unsubscribe>$/m);
    assert.match(head, /^List-Unsubscribe-Post: List-Unsubscribe=One-Click$/m);
    const boundary = head.match(/^Content-Type: multipart\/alternative; boundary="([^"]+)"/m)?.[1];
    assert.ok(boundary, "multipart/alternative with a boundary");
    const parts = mime.split(`--${boundary}`).slice(1, -1);
    assert.equal(parts.length, 2);
    assert.match(parts[0], /Content-Type: text\/plain; charset=utf-8/);
    assert.match(parts[0], /Plain part\. https:\/\/example\.com\/x/);
    assert.match(parts[1], /Content-Type: text\/html; charset=utf-8/);
    assert.match(parts[1], /<p>HTML <b>part<\/b><\/p>/);
    assert.ok(mime.includes(`--${boundary}--`), "closing boundary");
  });

  it("retries 429 and 5xx with growing backoff, then succeeds", async () => {
    const m = await mail();
    sendReplies = [{ status: 429, body: { error: { message: "Too many" } } }, { status: 503, body: "busy" }];
    const r = await m.deliver(campaignMsg);
    assert.equal(r.status, "sent");
    const s = sends();
    assert.equal(s.length, 3);
    const gap1 = s[1].at - s[0].at;
    const gap2 = s[2].at - s[1].at;
    assert.ok(gap1 >= 35, `first wait ~40 ms (was ${gap1})`);
    assert.ok(gap2 >= 75, `second wait ~80 ms (was ${gap2})`);
  });

  it("gives up after four tries on a lasting 5xx and marks it retryable", async () => {
    const m = await mail();
    sendReplies = Array.from({ length: 4 }, () => ({ status: 500, body: "down" }));
    const r = await m.deliver(campaignMsg);
    assert.equal(sends().length, 4);
    assert.equal(r.status, "failed");
    assert.ok(r.status === "failed" && r.retryable && !r.hold);
  });

  it("does not retry a 4xx", async () => {
    const m = await mail();
    sendReplies = [{ status: 400, body: { error: { code: 400, message: "Invalid To header" } } }];
    const r = await m.deliver(campaignMsg);
    assert.equal(sends().length, 1);
    assert.equal(r.status, "failed");
    assert.ok(r.status === "failed" && !r.retryable && /Gmail 400/.test(r.error));
  });

  it("gets a fresh token once on 401", async () => {
    const m = await mail();
    sendReplies = [{ status: 401, body: { error: "invalid credentials" } }];
    const r = await m.deliver(campaignMsg);
    assert.equal(r.status, "sent");
    assert.equal(tokens().length, 2);
    assert.equal(sends().length, 2);
  });

  it("puts the account on hold when Gmail's daily limit is hit, without sending the rest", async () => {
    const m = await mail();
    sendReplies = [{ status: 403, body: { error: { code: 403, message: "Daily user sending limit exceeded." } } }];
    const rs = await m.deliverMany([campaignMsg, campaignMsg, campaignMsg, campaignMsg], { kind: "campaign" });
    assert.ok(sends().length <= 3, "the pool stops after the first hold");
    assert.ok(rs.every((r) => r.status === "failed" || r.status === "sent"));
    const held = rs.filter((r) => r.status === "failed");
    assert.ok(held.length >= 1);
    assert.ok(held.every((r) => r.status === "failed" && r.hold && r.retryable));
  });

  it("explains an expired refresh token and holds instead of failing", async () => {
    const m = await mail();
    tokenReplies = [{ status: 400, body: { error: "invalid_grant", error_description: "Token has been expired or revoked." } }];
    const r = await m.deliver(campaignMsg);
    assert.equal(sends().length, 0);
    assert.equal(tokens().length, 1, "no retry on a 400 from the token endpoint");
    assert.ok(r.status === "failed" && r.hold && /pnpm gmail:token/.test(r.error));
  });
});
