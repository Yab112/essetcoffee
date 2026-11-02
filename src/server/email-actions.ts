"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import type { Outcome } from "@/lib/access/approvals";
import { AccessError, audit, requireStaff } from "@/lib/access/staff";
import { campaignRepo, campaignSendRepo, getDb, subscriberRepo } from "@/lib/db";
import { EMPTY_STATS, type Subscriber } from "@/lib/db/email-entities";
import { blocksSchema } from "@/lib/email/blocks";
import { proposeCampaignSend } from "@/lib/email/campaign-changes";
import { baseContext, listHeaders, recipientLinks } from "@/lib/email/context";
import { parseCsv } from "@/lib/email/csv";
import { audienceSize, processQueue, refreshStats } from "@/lib/email/queue";
import { mergeTags, renderEmail } from "@/lib/email/render";
import { normalizeEmail, normalizeTags, signup } from "@/lib/email/subscribers";
import { LOCALES } from "@/lib/i18n/config";
import { defaultFrom, deliver } from "@/lib/mail";

// Admin actions for email marketing. Each one checks its permission first,
// validates its input, and writes to the audit log. Results are plain
// messages the page shows inline.

export type EmailResult = { ok: true; message: string; id?: string; file?: string | null } | { ok: false; error: string };

async function run(fn: () => Promise<EmailResult>): Promise<EmailResult> {
  try {
    const r = await fn();
    refresh();
    return r;
  } catch (err) {
    if (err instanceof z.ZodError) return { ok: false, error: err.issues[0]?.message ?? "Please check the form." };
    if (err instanceof AccessError || (err instanceof Error && !("digest" in err))) return { ok: false, error: err.message };
    throw err;
  }
}

const uuid = z.uuid();
const tagList = z.array(z.string().max(40)).max(20).transform(normalizeTags);
const localeList = z.array(z.enum(LOCALES)).max(LOCALES.length);

// ---------- Campaigns ----------

const campaignInput = z.object({
  name: z.string().trim().min(1, "Give the campaign a name").max(160),
  subject: z.string().trim().max(200),
  preheader: z.string().trim().max(200),
  blocks: blocksSchema,
  locale: z.enum(LOCALES),
  audienceTags: tagList,
  audienceMatch: z.enum(["any", "all"]),
  audienceLocales: localeList,
  tracking: z.boolean(),
});
export type CampaignInput = z.input<typeof campaignInput>;

async function draft(id: string) {
  const c = await (await campaignRepo()).findOneBy({ id: uuid.parse(id) });
  if (!c) throw new Error("That campaign no longer exists.");
  return c;
}

export async function saveCampaign(id: string | null, input: CampaignInput) {
  const staff = await requireStaff("email.write");
  return run(async () => {
    const v = campaignInput.parse(input);
    const repo = await campaignRepo();
    if (id) {
      const c = await draft(id);
      if (c.status !== "draft") throw new Error("Only drafts can be edited. Duplicate it to make a new version.");
      await repo.update(c.id, v);
      await audit(staff, "email.campaign_saved", `campaign:${c.id}`, { name: v.name });
      return { ok: true, message: "Draft saved.", id: c.id };
    }
    const saved = await repo.save(repo.create({ ...v, status: "draft", stats: EMPTY_STATS, createdById: staff.id, createdByName: staff.name }));
    await audit(staff, "email.campaign_created", `campaign:${saved.id}`, { name: v.name });
    return { ok: true, message: "Draft created.", id: saved.id };
  });
}

export async function duplicateCampaign(id: string) {
  const staff = await requireStaff("email.write");
  return run(async () => {
    const c = await draft(id);
    const repo = await campaignRepo();
    const copy = await repo.save(
      repo.create({
        name: `${c.name} (copy)`.slice(0, 160),
        subject: c.subject,
        preheader: c.preheader,
        blocks: c.blocks,
        locale: c.locale,
        audienceTags: c.audienceTags,
        audienceMatch: c.audienceMatch,
        audienceLocales: c.audienceLocales,
        tracking: c.tracking,
        status: "draft",
        stats: EMPTY_STATS,
        createdById: staff.id,
        createdByName: staff.name,
      }),
    );
    await audit(staff, "email.campaign_duplicated", `campaign:${copy.id}`, { from: c.id });
    return { ok: true, message: "Copied to a new draft.", id: copy.id };
  });
}

export async function deleteCampaign(id: string) {
  const staff = await requireStaff("email.write");
  return run(async () => {
    const c = await draft(id);
    if (c.status === "sending" || c.status === "scheduled") throw new Error("Cancel the send first.");
    await (await campaignSendRepo()).delete({ campaignId: c.id });
    await (await campaignRepo()).delete({ id: c.id });
    await audit(staff, "email.campaign_deleted", `campaign:${c.id}`, { name: c.name, status: c.status });
    return { ok: true, message: "Campaign deleted." };
  });
}

/** Sends the editor's current content to the signed-in staff member only. */
export async function sendTestCampaign(input: CampaignInput) {
  const staff = await requireStaff("email.write");
  return run(async () => {
    const v = campaignInput.parse(input);
    if (!v.subject) throw new Error("Add a subject line first.");
    const ctx = await baseContext(v.locale);
    // A real (unsaved) subscriber id isn't needed: the links are marked as a test.
    const links = recipientLinks({ locale: v.locale, subscriberId: "00000000-0000-4000-8000-000000000000", campaignId: null });
    const recipient = { name: staff.name, email: staff.email, company: null };
    const { html, text } = renderEmail({ subject: v.subject, preheader: v.preheader, blocks: v.blocks }, { ...ctx, recipient, unsubscribeUrl: links.unsubscribePage });
    const r = await deliver({
      to: staff.email,
      from: await defaultFrom("marketing"),
      replyTo: process.env.MAIL_REPLY_TO || undefined,
      subject: `[Test] ${mergeTags(v.subject, recipient)}`,
      html,
      text,
      headers: listHeaders(links),
    });
    await audit(staff, "email.test_sent", null, { subject: v.subject, status: r.status });
    if (r.status === "sent") return { ok: true, message: `Test sent to ${staff.email}.` };
    if (r.status === "logged")
      return { ok: true, message: "Email isn’t set up, so nothing was sent. The test was written to the server log" + (r.file ? " and saved as a file:" : "."), file: r.file };
    throw new Error(`Sending failed: ${r.error}`);
  });
}

function describe(o: Outcome): EmailResult {
  if (o.kind === "pending")
    return { ok: true, message: `${o.replaced ? "Replaced your earlier request. " : ""}Sent for approval: another person with “Send campaigns” has to approve it before anything goes out.` };
  return { ok: true, message: o.result.scheduledAt ? "Scheduled. Nobody else could approve, so it was scheduled straight away (recorded in the audit log)." : `Sending to ${o.result.queued} subscribers now. Nobody else could approve, so it started straight away (recorded in the audit log).` };
}

export async function requestCampaignSend(id: string, scheduledAt: string | null) {
  const staff = await requireStaff("email.send");
  return run(async () => {
    let at: Date | null = null;
    if (scheduledAt) {
      at = new Date(z.iso.datetime({ offset: true }).or(z.iso.datetime({ local: true })).parse(scheduledAt));
      if (Number.isNaN(at.getTime())) throw new Error("Pick a valid date and time.");
      if (at.getTime() < Date.now() - 60_000) throw new Error("The scheduled time is in the past.");
    }
    return describe(await proposeCampaignSend(staff, uuid.parse(id), at));
  });
}

/** Stops a scheduled or running send. Rows not yet sent are skipped. */
export async function cancelCampaign(id: string) {
  const staff = await requireStaff("email.send");
  return run(async () => {
    const c = await draft(id);
    const repo = await campaignRepo();
    if (c.status === "scheduled") {
      await repo.update(c.id, { status: "draft", scheduledAt: null });
      await audit(staff, "email.campaign_unscheduled", `campaign:${c.id}`);
      return { ok: true, message: "Unscheduled. It is a draft again." };
    }
    if (c.status !== "sending") throw new Error("Only a scheduled or sending campaign can be stopped.");
    await repo.update(c.id, { status: "cancelled", finishedAt: new Date() });
    await (await getDb()).query(`UPDATE email_campaign_sends SET status = 'skipped', error = 'Cancelled' WHERE campaign_id = $1 AND status = 'queued'`, [c.id]);
    await refreshStats(c.id);
    await audit(staff, "email.campaign_cancelled", `campaign:${c.id}`);
    return { ok: true, message: "Stopped. Emails already sent stay sent." };
  });
}

/** Nudges the queue from the admin (the cron route does this every few minutes). */
export async function runQueueNow() {
  const staff = await requireStaff("email.send");
  return run(async () => {
    const r = await processQueue(60_000);
    await audit(staff, "email.queue_run", null, r);
    if (r.error) throw new Error(r.error);
    if (r.skipped) throw new Error(r.skipped);
    return { ok: true, message: `Processed ${r.batches} batch${r.batches === 1 ? "" : "es"}${r.finished.length ? `, ${r.finished.length} campaign(s) finished` : ""}.` };
  });
}

export async function previewAudience(input: { audienceTags: string[]; audienceMatch: "any" | "all"; audienceLocales: string[] }) {
  await requireStaff("email.view");
  const v = z.object({ audienceTags: tagList, audienceMatch: z.enum(["any", "all"]), audienceLocales: localeList }).parse(input);
  return audienceSize(v);
}

// ---------- Subscribers ----------

const subscriberInput = z.object({
  email: z.email("Enter a valid email").max(200),
  name: z.string().trim().max(120).optional(),
  company: z.string().trim().max(160).optional(),
  country: z.string().trim().max(80).optional(),
  locale: z.enum(LOCALES).default("en"),
  tags: tagList.default([]),
  /** The staff member confirms the person agreed; otherwise a confirmation email goes out. */
  consent: z.boolean(),
});

export async function addSubscriber(input: z.input<typeof subscriberInput>) {
  const staff = await requireStaff("email.manage");
  return run(async () => {
    const v = subscriberInput.parse(input);
    const email = normalizeEmail(v.email);
    const repo = await subscriberRepo();
    const existing = await repo.findOneBy({ email });
    if (existing && existing.status !== "pending") throw new Error(`${email} is already on the list (${existing.status}).`);
    const blank = (s?: string) => s || null;
    if (!v.consent) {
      const r = await signup({ email, name: blank(v.name), company: blank(v.company), country: blank(v.country), locale: v.locale, tags: v.tags, source: "admin", consentNote: `Added by ${staff.name}; confirmation email sent` });
      await audit(staff, "email.subscriber_invited", `subscriber:${email}`);
      return { ok: true, message: r.devLink ? `Added as pending. Email isn’t set up, so send them this confirmation link yourself: ${r.devLink}` : `Added as pending. ${email} has been sent a confirmation email.` };
    }
    const fields: Partial<Subscriber> = {
      name: blank(v.name),
      company: blank(v.company),
      country: blank(v.country),
      locale: v.locale,
      tags: v.tags,
      status: "active",
      confirmedAt: new Date(),
      consentNote: `Added by ${staff.name} (consent confirmed)`,
    };
    if (existing) await repo.update(existing.id, fields);
    else await repo.save(repo.create({ email, source: "admin", ...fields }));
    await audit(staff, "email.subscriber_added", `subscriber:${email}`);
    return { ok: true, message: `${email} added.` };
  });
}

export async function updateSubscriber(id: string, input: { name?: string; company?: string; country?: string; locale?: string; tags: string[] }) {
  const staff = await requireStaff("email.manage");
  return run(async () => {
    const v = z
      .object({ name: z.string().trim().max(120).optional(), company: z.string().trim().max(160).optional(), country: z.string().trim().max(80).optional(), locale: z.enum(LOCALES).optional(), tags: tagList })
      .parse(input);
    const repo = await subscriberRepo();
    const s = await repo.findOneBy({ id: uuid.parse(id) });
    if (!s) throw new Error("That subscriber no longer exists.");
    await repo.update(s.id, { name: v.name || null, company: v.company || null, country: v.country || null, locale: v.locale ?? s.locale, tags: v.tags });
    await audit(staff, "email.subscriber_updated", `subscriber:${s.email}`);
    return { ok: true, message: "Saved." };
  });
}

export async function setSubscriberTags(ids: string[], add: string[], remove: string[]) {
  const staff = await requireStaff("email.manage");
  return run(async () => {
    const list = z.array(uuid).min(1).max(500).parse(ids);
    const plus = tagList.parse(add);
    const minus = tagList.parse(remove);
    await (await getDb()).query(
      `UPDATE email_subscribers SET tags = ARRAY(SELECT DISTINCT t FROM unnest(tags || $2::varchar[]) t WHERE NOT t = ANY($3::varchar[])), updated_at = now() WHERE id = ANY($1::uuid[])`,
      [list, plus, minus],
    );
    await audit(staff, "email.subscribers_tagged", null, { count: list.length, add: plus, remove: minus });
    return { ok: true, message: `Updated ${list.length} subscriber${list.length === 1 ? "" : "s"}.` };
  });
}

export async function unsubscribeSubscriber(id: string) {
  const staff = await requireStaff("email.manage");
  return run(async () => {
    const repo = await subscriberRepo();
    const s = await repo.findOneBy({ id: uuid.parse(id) });
    if (!s) throw new Error("That subscriber no longer exists.");
    await repo.update(s.id, { status: "unsubscribed", unsubscribedAt: new Date(), confirmTokenHash: null });
    await audit(staff, "email.subscriber_unsubscribed", `subscriber:${s.email}`);
    return { ok: true, message: `${s.email} unsubscribed.` };
  });
}

/** Erases a person completely, including their send history (GDPR erasure). */
export async function deleteSubscriber(id: string) {
  const staff = await requireStaff("email.manage");
  return run(async () => {
    const repo = await subscriberRepo();
    const s = await repo.findOneBy({ id: uuid.parse(id) });
    if (!s) throw new Error("That subscriber no longer exists.");
    await (await campaignSendRepo()).delete({ subscriberId: s.id });
    await repo.delete({ id: s.id });
    await audit(staff, "email.subscriber_deleted", `subscriber:${s.email}`);
    return { ok: true, message: `${s.email} and their history were deleted.` };
  });
}

export async function resendConfirmation(id: string) {
  const staff = await requireStaff("email.manage");
  return run(async () => {
    const s = await (await subscriberRepo()).findOneBy({ id: uuid.parse(id) });
    if (!s) throw new Error("That subscriber no longer exists.");
    if (s.status !== "pending") throw new Error("Only pending subscribers need a confirmation email.");
    const r = await signup({ email: s.email, locale: s.locale, source: "admin", consentNote: s.consentNote ?? `Confirmation re-sent by ${staff.name}` });
    await audit(staff, "email.confirmation_resent", `subscriber:${s.email}`);
    if (r.status === "cooldown") throw new Error("A confirmation was sent less than 10 minutes ago. Give it a moment.");
    return { ok: true, message: r.devLink ? `Email isn’t set up. Confirmation link: ${r.devLink}` : `Confirmation email sent to ${s.email}.` };
  });
}

// ---------- Import ----------

const MAX_IMPORT_BYTES = 2 * 1024 * 1024;
const MAX_IMPORT_ROWS = 10_000;
const EMAIL_RE = /^[^\s@<>(),;:"]+@[^\s@<>(),;:"]+\.[^\s@<>(),;:"]{2,}$/;

export type ImportResult = EmailResult & { added?: number; updated?: number; skipped?: number; invalid?: number };

/**
 * CSV with a header row. Recognised columns: email (required), name, company,
 * country, locale/language, tags (separated by | or ;). Unsubscribed and
 * bounced people are never re-activated by an import.
 */
export async function importSubscribers(form: FormData): Promise<ImportResult> {
  const staff = await requireStaff("email.manage");
  return run(async () => {
    const file = form.get("file");
    if (!(file instanceof File) || file.size === 0) throw new Error("Choose a CSV file.");
    if (file.size > MAX_IMPORT_BYTES) throw new Error("The file is larger than 2 MB. Split it into smaller files.");
    if (form.get("consent") !== "on") throw new Error("Confirm that everyone in the file agreed to receive your emails.");
    const extraTags = normalizeTags(String(form.get("tags") ?? "").split(/[,;|]/));

    const rows = parseCsv(await file.text(), MAX_IMPORT_ROWS + 1);
    if (rows.length < 2) throw new Error("The file needs a header row and at least one person.");
    const header = rows[0].map((h) => h.trim().toLowerCase().replace(/[^a-z]/g, ""));
    const col = (...names: string[]) => header.findIndex((h) => names.includes(h));
    const ci = { email: col("email", "emailaddress", "mail"), name: col("name", "fullname", "contact"), company: col("company", "organisation", "organization"), country: col("country"), locale: col("locale", "language", "lang"), tags: col("tags", "tag", "groups") };
    if (ci.email < 0) throw new Error("No “email” column found in the header row.");

    type Row = { email: string; name: string | null; company: string | null; country: string | null; locale: string; tags: string[] };
    const byEmail = new Map<string, Row>();
    let invalid = 0;
    for (const r of rows.slice(1, MAX_IMPORT_ROWS + 1)) {
      const email = normalizeEmail(r[ci.email] ?? "");
      if (!EMAIL_RE.test(email) || email.length > 200) {
        invalid++;
        continue;
      }
      const cell = (i: number, max: number) => (i >= 0 ? (r[i] ?? "").trim().slice(0, max) || null : null);
      const loc = (cell(ci.locale, 5) ?? "en").toLowerCase().slice(0, 2);
      byEmail.set(email, {
        email,
        name: cell(ci.name, 120),
        company: cell(ci.company, 160),
        country: cell(ci.country, 80),
        locale: (LOCALES as readonly string[]).includes(loc) ? loc : "en",
        tags: normalizeTags([...(cell(ci.tags, 400)?.split(/[|;,]/) ?? []), ...extraTags]),
      });
    }
    const list = [...byEmail.values()];
    if (!list.length) throw new Error("No valid email addresses found.");

    const db = await getDb();
    const note = `CSV import by ${staff.name} (consent confirmed)`.slice(0, 200);
    let added = 0;
    let updated = 0;
    // In chunks, one statement each: new people become active; people already
    // on the list get the new tags and missing details, their status untouched.
    for (let i = 0; i < list.length; i += 500) {
      const chunk = list.slice(i, i + 500);
      const res: { inserted: boolean }[] = await db.query(
        `INSERT INTO email_subscribers (email, name, company, country, locale, tags, source, status, confirmed_at, consent_note)
         SELECT v.email, v.name, v.company, v.country, v.locale, string_to_array(v.tags, '|')::varchar[], 'import', 'active', now(), $7
           FROM unnest($1::varchar[], $2::varchar[], $3::varchar[], $4::varchar[], $5::varchar[], $6::text[]) AS v(email, name, company, country, locale, tags)
         ON CONFLICT (email) DO UPDATE SET
           tags = ARRAY(SELECT DISTINCT t FROM unnest(email_subscribers.tags || EXCLUDED.tags) t WHERE t <> ''),
           name = COALESCE(email_subscribers.name, EXCLUDED.name),
           company = COALESCE(email_subscribers.company, EXCLUDED.company),
           country = COALESCE(email_subscribers.country, EXCLUDED.country),
           status = CASE WHEN email_subscribers.status = 'pending' THEN 'active' ELSE email_subscribers.status END,
           confirmed_at = CASE WHEN email_subscribers.status = 'pending' THEN now() ELSE email_subscribers.confirmed_at END,
           updated_at = now()
         RETURNING (xmax = 0) AS inserted`,
        [
          chunk.map((r) => r.email),
          chunk.map((r) => r.name),
          chunk.map((r) => r.company),
          chunk.map((r) => r.country),
          chunk.map((r) => r.locale),
          chunk.map((r) => r.tags.join("|")),
          note,
        ],
      );
      for (const r of res) {
        if (r.inserted) added++;
        else updated++;
      }
    }
    await audit(staff, "email.subscribers_imported", null, { file: file.name, added, updated, invalid, tags: extraTags });
    return {
      ok: true,
      message: `Imported ${file.name}: ${added} added, ${updated} already on the list (tags merged; unsubscribed people stay unsubscribed)${invalid ? `, ${invalid} rows without a valid email skipped` : ""}.`,
      added,
      updated,
      invalid,
    } as ImportResult;
  });
}
