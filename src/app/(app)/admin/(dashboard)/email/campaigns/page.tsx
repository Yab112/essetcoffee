import Link from "next/link";
import { Suspense } from "react";
import { amFor, TableCaption } from "@/components/admin/content-bits";
import { CampaignStatusBadge, pct } from "@/components/admin/email/email-bits";
import { EmptyState, Notice, relTime, Stat, StatStrip } from "@/components/admin/kit";
import { PageBody, PageHeader } from "@/components/admin/page-header";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { pendingByTarget } from "@/lib/access/approvals";
import { can, currentStaff } from "@/lib/access/staff";
import { adminListCampaigns, subscriberOverview } from "@/lib/data/email";
import { mailTransport } from "@/lib/mail";

export const metadata = { title: "Campaigns" };

const DESCRIPTION = "Newsletters to buyers: offer lists, harvest news, exhibition invitations.";

export default function CampaignsPage() {
  return (
    <>
      <Suspense fallback={<PageHeader title="Campaigns" am={amFor("/admin/email/campaigns")} description={DESCRIPTION} />}>
        <Header />
      </Suspense>
      <PageBody className="space-y-6">
        <Suspense fallback={<Skeleton className="h-96 w-full" />}>
          <Body />
        </Suspense>
      </PageBody>
    </>
  );
}

async function Header() {
  const staff = await currentStaff();
  return (
    <PageHeader title="Campaigns" am={amFor("/admin/email/campaigns")} description={DESCRIPTION}>
      {can(staff, "email.write") && (
        <Button size="sm" asChild>
          <Link href="/admin/email/campaigns/new">New campaign</Link>
        </Button>
      )}
    </PageHeader>
  );
}

async function Body() {
  const [rows, overview, waiting] = await Promise.all([adminListCampaigns(), subscriberOverview(), pendingByTarget("campaign:")]);
  const transport = mailTransport();
  const last = rows.find((r) => r.status === "sent");
  return (
    <>
      {transport === "none" && (
        <Notice tone="warning">
          Email isn’t set up on this server. Add RESEND_API_KEY (free plan) or SMTP_HOST (paid plan) to send. Until then tests and sends are only written to the server log.
        </Notice>
      )}
      <StatStrip>
        <Stat label="Subscribed" value={overview.counts.active} hint={<Link href="/admin/email/subscribers" className="hover:underline">See the list ›</Link>} />
        <Stat label="Waiting for confirmation" value={overview.counts.pending} />
        <Stat label="Unsubscribed" value={overview.counts.unsubscribed} hint={overview.counts.bounced ? `${overview.counts.bounced} bounced` : undefined} />
        <Stat label="Last campaign opened" value={last ? pct(last.stats.opened, last.stats.sent + last.stats.logged) : "—"} hint={last ? last.name : "Nothing sent yet"} />
      </StatStrip>
      {rows.length === 0 ? (
        <EmptyState title="No campaigns yet">Create one to send new lots, harvest news or an exhibition invitation to your subscribers.</EmptyState>
      ) : (
        <>
          <TableCaption>
            <span>
              {rows.length} campaign{rows.length === 1 ? "" : "s"}
            </span>
            <span>Sending by {transport === "smtp" ? "SMTP" : transport === "resend" ? "Resend" : "nothing (not set up)"}</span>
          </TableCaption>
          <div className="overflow-x-auto">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Campaign</th>
                  <th>Status</th>
                  <th className="text-end">Recipients</th>
                  <th className="text-end">Opened</th>
                  <th className="text-end">Clicked</th>
                  <th className="text-end">Updated</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((c) => {
                  const delivered = c.stats.sent + c.stats.logged;
                  return (
                    <tr key={c.id} className="relative">
                      <td className="max-w-96">
                        <Link href={`/admin/email/campaigns/${c.id}`} className="group block after:absolute after:inset-0">
                          <span className="block truncate font-medium text-primary group-hover:underline">{c.name}</span>
                          <span className="block truncate text-[11px] text-muted-foreground">{c.subject || "No subject"}</span>
                        </Link>
                      </td>
                      <td>
                        <CampaignStatusBadge status={c.status} waiting={waiting.has(`campaign:${c.id}`)} />
                      </td>
                      <td className="text-end tabular-nums">{c.stats.total || "—"}</td>
                      <td className="text-end tabular-nums">{c.tracking && delivered ? pct(c.stats.opened, delivered) : "—"}</td>
                      <td className="text-end tabular-nums">{c.tracking && delivered ? pct(c.stats.clicked, delivered) : "—"}</td>
                      <td className="text-end whitespace-nowrap text-muted-foreground">{relTime(c.updatedAt)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </>
  );
}
