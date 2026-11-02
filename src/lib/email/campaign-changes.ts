import "server-only";
import { createHash } from "node:crypto";
import { after } from "next/server";
import { requestChange, type Outcome } from "@/lib/access/approvals";
import type { Staff } from "@/lib/access/staff";
import { campaignRepo } from "@/lib/db";
import type { Campaign } from "@/lib/db/email-entities";
import { mailTransport } from "@/lib/mail";
import { audienceSize, campaignBlocks, enqueue, processQueue } from "./queue";

// Sending a campaign goes through the second-person approval flow: the
// request stores a fingerprint of the campaign, and the send only runs if
// the campaign is still exactly what the approver looked at.

export function campaignFingerprint(c: Pick<Campaign, "subject" | "preheader" | "blocks" | "locale" | "audienceTags" | "audienceMatch" | "audienceLocales" | "tracking">) {
  return createHash("sha256")
    .update(JSON.stringify([c.subject, c.preheader, c.blocks, c.locale, [...c.audienceTags].sort(), c.audienceMatch, [...c.audienceLocales].sort(), c.tracking]))
    .digest("hex");
}

export function audienceLabel(c: Pick<Campaign, "audienceTags" | "audienceMatch" | "audienceLocales">) {
  const parts: string[] = [];
  parts.push(c.audienceTags.length ? `tagged ${c.audienceTags.join(c.audienceMatch === "all" ? " + " : " or ")}` : "everyone subscribed");
  if (c.audienceLocales.length) parts.push(`in ${c.audienceLocales.map((l) => l.toUpperCase()).join(", ")}`);
  return parts.join(" ");
}

/** Problems that stop a campaign from being sent, or null. */
export function sendProblem(c: Campaign) {
  if (c.status !== "draft") return "Only a draft can be sent. This campaign is already " + c.status + ".";
  if (!c.subject.trim()) return "Add a subject line first.";
  if (!campaignBlocks(c).length) return "The email is empty. Add some content first.";
  if (mailTransport() === "none" && process.env.NODE_ENV === "production") return "Email isn’t set up on the server (connect Gmail: GMAIL_* settings, or SMTP_HOST).";
  return null;
}

export async function proposeCampaignSend(staff: Staff, id: string, scheduledAt: Date | null): Promise<Outcome> {
  const c = await (await campaignRepo()).findOneBy({ id });
  if (!c) throw new Error("That campaign no longer exists.");
  const problem = sendProblem(c);
  if (problem) throw new Error(problem);
  const n = await audienceSize(c);
  if (n === 0) throw new Error("Nobody matches this audience yet. Check the tags and languages.");
  const when = scheduledAt ? `on ${scheduledAt.toUTCString().replace(/:\d\d GMT/, " UTC")}` : "as soon as it is approved";
  return requestChange(staff, {
    action: "email.send",
    target: `campaign:${id}`,
    title: `Send campaign “${c.name}”`,
    summary: `“${c.subject}” to ${n} subscriber${n === 1 ? "" : "s"} (${audienceLabel(c)}), ${when}.`,
    payload: { campaignId: id, scheduledAt: scheduledAt?.toISOString() ?? null, fingerprint: campaignFingerprint(c), recipients: n, subject: c.subject, name: c.name },
  });
}

export async function applyCampaignSend(p: { campaignId: string; scheduledAt: string | null; fingerprint: string }, actor: Staff) {
  const repo = await campaignRepo();
  const c = await repo.findOneBy({ id: p.campaignId });
  if (!c) throw new Error("The campaign was deleted after this was requested.");
  const problem = sendProblem(c);
  if (problem) throw new Error(problem);
  if (campaignFingerprint(c) !== p.fingerprint) throw new Error("The campaign was edited after sending was requested. Ask again so the new version is approved.");

  const at = p.scheduledAt ? new Date(p.scheduledAt) : null;
  const sentBy = { sentById: actor.id, sentByName: actor.name };
  if (at && at.getTime() > Date.now() + 60_000) {
    await repo.update(c.id, { status: "scheduled", scheduledAt: at, ...sentBy });
    return { campaignId: c.id, scheduledAt: at.toISOString() };
  }
  await repo.update(c.id, { status: "sending", startedAt: new Date(), scheduledAt: null, ...sentBy });
  const stats = await enqueue({ ...c, status: "sending" });
  // Start right away, after the response; the cron route picks up anything left.
  after(() => processQueue().then((r) => r.error && console.error("[email] background run:", r.error)));
  return { campaignId: c.id, queued: stats.total };
}
