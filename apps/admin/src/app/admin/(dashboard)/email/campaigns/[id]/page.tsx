import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CampaignActions } from "@/components/admin/email/campaign-actions";
import { EmailBuilder } from "@/components/admin/email/builder/builder";
import { SafePreview } from "@/components/admin/email/builder/preview";
import { CampaignStatusBadge, pct } from "@/components/admin/email/email-bits";
import { Notice, Panel, Stat, StatStrip } from "@/components/admin/kit";
import { PageBody, PageHeader } from "@/components/admin/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { can, currentStaff } from "@/lib/access/staff";
import { adminGetCampaign, campaignEditorData, campaignFailures } from "@/lib/data/email";
import { waitingChange } from "@/lib/data/waiting";
import { campaignBlocks, sendingProgress } from "@/lib/email/queue";
import { audienceLabel } from "@/lib/email/campaign-changes";
import { baseContext } from "@/lib/email/context";
import { renderEmail } from "@eset/shared/email/render";
import { isLocale, type Locale } from "@eset/shared/i18n/config";
import { mailInfo } from "@/lib/admin-pages";
import { uploadsEnabled } from "@/server/content-actions";

export const metadata = { title: "Campaign" };

const crumbs = [{ label: "Campaigns", href: "/admin/email/campaigns" }];

export default function CampaignPage({ params }: PageProps<"/admin/email/campaigns/[id]">) {
  return (
    <Suspense
      fallback={
        <>
          <PageHeader title="Campaign" crumbs={crumbs} />
          <PageBody>
            <Skeleton className="h-[40rem] w-full" />
          </PageBody>
        </>
      }
    >
      <Campaign params={params} />
    </Suspense>
  );
}

const fmtDate = (d: string | Date | null) => (d ? new Date(d).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" }) + " UTC" : "—");

async function Campaign({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [c, staff, waiting] = await Promise.all([adminGetCampaign(id), currentStaff(), waitingChange(`campaign:${id}`)]);
  if (!c || !staff) notFound();
  const canWrite = can(staff, "email.write");
  const canSend = can(staff, "email.send");
  const locale: Locale = isLocale(c.locale) ? c.locale : "en";

  const header = (
    <PageHeader title={c.name} description={c.subject || "No subject yet"} crumbs={crumbs}>
      <CampaignStatusBadge status={c.status} waiting={!!waiting} />
      <CampaignActions id={c.id} status={c.status} canWrite={canWrite} canSend={canSend} />
    </PageHeader>
  );

  if (c.status === "draft" && canWrite) {
    const [data, uploads, mail] = await Promise.all([campaignEditorData(), uploadsEnabled(), mailInfo()]);
    return (
      <>
        {header}
        <PageBody className="space-y-4">
          {mail.transport === "none" && (
            <Notice tone="warning">Email isn’t set up on this server (set SMTP_* or GMAIL_* on the API server), so tests are written to the server log instead of being sent.</Notice>
          )}
          <EmailBuilder
            id={c.id}
            initial={{
              name: c.name,
              subject: c.subject,
              preheader: c.preheader,
              blocks: campaignBlocks(c),
              locale,
              audienceTags: c.audienceTags,
              audienceMatch: c.audienceMatch,
              audienceLocales: c.audienceLocales.filter(isLocale),
              tracking: c.tracking,
            }}
            data={{ contexts: data.contexts, lots: data.lots, links: data.links, people: data.people, events: data.events, groups: data.groups, localeCounts: data.localeCounts, sender: data.sender }}
            canSend={canSend}
            staffEmail={staff.email}
            waiting={waiting}
            uploads={uploads}
          />
        </PageBody>
      </>
    );
  }

  const [ctx, failures, progress] = await Promise.all([baseContext(locale), campaignFailures(c.id), c.status === "sending" ? sendingProgress(c.id) : null]);
  const { html } = renderEmail({ subject: c.subject, preheader: c.preheader, blocks: campaignBlocks(c) }, { ...ctx, recipient: { name: "Amina Haddad", company: "Harbour Roasters" }, unsubscribeUrl: "#" });
  const s = c.stats;
  const delivered = s.sent + s.logged;

  return (
    <>
      {header}
      <PageBody className="space-y-6">
        {c.status === "scheduled" && <Notice tone="neutral">Scheduled for {fmtDate(c.scheduledAt)}. It is checked every few minutes and starts on its own.</Notice>}
        {c.status === "sending" && <Notice tone="warning">{progress}</Notice>}
        {s.logged > 0 && <Notice tone="warning">{s.logged} emails were only written to the server log because email isn’t set up on this server.</Notice>}
        <StatStrip>
          <Stat label="Recipients" value={s.total} hint={audienceLabel(c)} />
          <Stat label="Sent" value={delivered} hint={s.failed ? `${s.failed} failed` : "None failed"} attention={s.failed > 0} />
          <Stat label="Opened" value={c.tracking ? pct(s.opened, delivered) : "Off"} hint={c.tracking ? `${s.opened} people · a rough signal` : "Counting was turned off"} />
          <Stat label="Clicked" value={c.tracking ? pct(s.clicked, delivered) : "Off"} hint={c.tracking ? `${s.clicked} people` : undefined} />
        </StatStrip>
        <div className="grid gap-6 xl:grid-cols-[20rem_minmax(0,1fr)]">
          <Panel title="Details">
            <dl className="grid grid-cols-[6rem_1fr] gap-x-4 gap-y-2 text-xs">
              <dt className="text-muted-foreground">Subject</dt>
              <dd className="font-medium">{c.subject}</dd>
              <dt className="text-muted-foreground">Preview</dt>
              <dd>{c.preheader || "—"}</dd>
              <dt className="text-muted-foreground">Language</dt>
              <dd>{locale.toUpperCase()}</dd>
              <dt className="text-muted-foreground">Started</dt>
              <dd>{fmtDate(c.startedAt)}</dd>
              <dt className="text-muted-foreground">Finished</dt>
              <dd>{fmtDate(c.finishedAt)}</dd>
              <dt className="text-muted-foreground">Approved by</dt>
              <dd>{c.sentByName ?? "—"}</dd>
              <dt className="text-muted-foreground">Written by</dt>
              <dd>{c.createdByName ?? "—"}</dd>
            </dl>
            {failures.length > 0 && (
              <div className="mt-4 border-t pt-3">
                <p className="mb-2 text-xs font-semibold">Failed</p>
                <ul className="space-y-1.5 text-[11px]">
                  {failures.map((f) => (
                    <li key={f.id}>
                      <span className="font-medium">{f.email}</span>
                      <span className="block break-words text-muted-foreground">{f.error}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </Panel>
          <div className="border p-3">
            <SafePreview html={html} mode="desktop" />
          </div>
        </div>
      </PageBody>
    </>
  );
}
