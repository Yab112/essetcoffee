// The SMTP transport against a local Mailpit (a fake mail server that keeps
// everything it receives). Skipped unless MAILPIT_SMTP_PORT is set:
//
//   docker run -d --rm --name mailpit-test -p 127.0.0.1:18025:1025 -p 127.0.0.1:18026:8025 \
//     axllent/mailpit:v1.27 --smtp-auth-accept-any --smtp-auth-allow-insecure
//   MAILPIT_SMTP_PORT=18025 MAILPIT_API_PORT=18026 pnpm test:mail
//   docker rm -f mailpit-test
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";

const smtpPort = process.env.MAILPIT_SMTP_PORT;
const api = `http://127.0.0.1:${process.env.MAILPIT_API_PORT ?? "8025"}/api/v1`;

describe("smtp transport (Mailpit)", { skip: !smtpPort && "MAILPIT_SMTP_PORT not set" }, () => {
  before(async () => {
    for (const k of ["GMAIL_CLIENT_ID", "GMAIL_CLIENT_SECRET", "GMAIL_REFRESH_TOKEN", "GMAIL_USER", "MAIL_FROM", "MARKETING_FROM", "INQUIRY_NOTIFY_FROM", "DATABASE_URL"]) delete process.env[k];
    Object.assign(process.env, {
      SMTP_HOST: "127.0.0.1",
      SMTP_PORT: smtpPort,
      SMTP_SECURE: "false",
      SMTP_USER: "eset.test@gmail.com",
      SMTP_PASS: "abcd efgh ijkl mnop",
      MAIL_RATE_PER_SECOND: "50",
    });
    await fetch(`${api}/messages`, { method: "DELETE" });
  });

  // The pooled connection would keep the test process alive.
  after(() => (globalThis as { __smtp?: { close(): void } }).__smtp?.close());

  it("delivers html + text with reply-to and List-Unsubscribe headers", async () => {
    const m = await import("../src/lib/mail");
    assert.equal(m.mailTransport(), "smtp");
    assert.match(await m.defaultFrom(), /<eset\.test@gmail\.com>$/);
    const rs = await m.deliverMany(
      ["a@example.com", "b@example.com"].map((to) => ({
        to,
        replyTo: "sales@example.com",
        subject: "Harvest news ☕",
        text: "Plain body https://example.com/x",
        html: "<p>HTML <b>body</b></p>",
        headers: { "List-Unsubscribe": "<https://example.com/u/abc>", "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" },
      })),
      { kind: "campaign" },
    );
    assert.deepEqual(rs.map((r) => r.status), ["sent", "sent"]);

    const list = (await (await fetch(`${api}/messages`)).json()) as { messages: { ID: string; To: { Address: string }[] }[] };
    assert.equal(list.messages.length, 2);
    const id = list.messages.find((x) => x.To[0].Address === "a@example.com")!.ID;
    const msg = (await (await fetch(`${api}/message/${id}`)).json()) as { Subject: string; Text: string; HTML: string; From: { Address: string }; ReplyTo: { Address: string }[] };
    assert.equal(msg.Subject, "Harvest news ☕");
    assert.match(msg.Text, /Plain body https:\/\/example\.com\/x/);
    assert.match(msg.HTML, /<b>body<\/b>/);
    assert.equal(msg.From.Address, "eset.test@gmail.com");
    assert.equal(msg.ReplyTo[0].Address, "sales@example.com");
    const headers = (await (await fetch(`${api}/message/${id}/headers`)).json()) as Record<string, string[]>;
    assert.deepEqual(headers["List-Unsubscribe"], ["<https://example.com/u/abc>"]);
    assert.deepEqual(headers["List-Unsubscribe-Post"], ["List-Unsubscribe=One-Click"]);
    assert.match(headers["Content-Type"][0], /multipart\/alternative/);
  });
});
