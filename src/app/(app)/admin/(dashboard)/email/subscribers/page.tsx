import Link from "next/link";
import { Suspense } from "react";
import { amFor, TableCaption } from "@/components/admin/content-bits";
import { SubscriberStatusBadge } from "@/components/admin/email/email-bits";
import { AddSubscriber, ImportSubscribers, SubscriberFilters, SubscriberRowActions } from "@/components/admin/email/subscriber-tools";
import { EmptyState, Panel, relTime, Stat, StatStrip } from "@/components/admin/kit";
import { PageBody, PageHeader } from "@/components/admin/page-header";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { can, currentStaff } from "@/lib/access/staff";
import { adminListSubscribers, parseSubscriberFilters, subscriberOverview } from "@/lib/data/email";

export const metadata = { title: "Subscribers" };

type SP = Record<string, string | string[] | undefined>;
const DESCRIPTION = "Everyone on the mailing list. Only confirmed (subscribed) people receive campaigns.";

export default function SubscribersPage({ searchParams }: PageProps<"/admin/email/subscribers">) {
  return (
    <>
      <Suspense fallback={<PageHeader title="Subscribers" am={amFor("/admin/email/subscribers")} description={DESCRIPTION} />}>
        <Header searchParams={searchParams as Promise<SP>} />
      </Suspense>
      <PageBody className="space-y-6">
        <Suspense fallback={<Skeleton className="h-96 w-full" />}>
          <Body searchParams={searchParams as Promise<SP>} />
        </Suspense>
      </PageBody>
    </>
  );
}

async function Header({ searchParams }: { searchParams: Promise<SP> }) {
  const [staff, sp] = await Promise.all([currentStaff(), searchParams]);
  const q = new URLSearchParams();
  for (const k of ["q", "status", "tag", "locale"]) {
    const v = sp[k];
    const one = Array.isArray(v) ? v[0] : v;
    if (one) q.set(k, one);
  }
  return (
    <PageHeader title="Subscribers" am={amFor("/admin/email/subscribers")} description={DESCRIPTION}>
      {can(staff, "email.export") && (
        <Button size="sm" variant="outline" asChild>
          <a href={`/api/admin/email/subscribers${q.size ? `?${q}` : ""}`}>Export CSV</a>
        </Button>
      )}
    </PageHeader>
  );
}

async function Body({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const filters = parseSubscriberFilters(sp);
  const [{ rows, total, pages }, overview, staff] = await Promise.all([adminListSubscribers(filters), subscriberOverview(), currentStaff()]);
  const canManage = can(staff, "email.manage");
  const pageHref = (p: number) => {
    const q = new URLSearchParams();
    for (const [k, v] of Object.entries(sp)) {
      const one = Array.isArray(v) ? v[0] : v;
      if (one && k !== "page") q.set(k, one);
    }
    if (p > 1) q.set("page", String(p));
    return q.size ? `/admin/email/subscribers?${q}` : "/admin/email/subscribers";
  };

  return (
    <>
      <StatStrip>
        <Stat label="Subscribed" value={overview.counts.active} />
        <Stat label="Waiting for confirmation" value={overview.counts.pending} />
        <Stat label="Unsubscribed" value={overview.counts.unsubscribed} />
        <Stat label="Bounced" value={overview.counts.bounced} attention={overview.counts.bounced > 0} />
      </StatStrip>
      <SubscriberFilters tags={overview.tags.map((t) => t.tag)} />
      {rows.length === 0 ? (
        <EmptyState title="Nobody here">
          {filters.q || filters.status || filters.tag || filters.locale ? "Nothing matches these filters." : "People who sign up in the website footer or tick the box on a request form appear here."}
        </EmptyState>
      ) : (
        <>
          <TableCaption>
            <span>
              {total} {total === 1 ? "person" : "people"}
            </span>
            {pages > 1 && (
              <span>
                Page {filters.page} of {pages}
              </span>
            )}
          </TableCaption>
          <div className="overflow-x-auto">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Email</th>
                  <th>Status</th>
                  <th>Tags</th>
                  <th>Source</th>
                  <th className="text-end">Joined</th>
                  {canManage && <th className="text-end">Actions</th>}
                </tr>
              </thead>
              <tbody>
                {rows.map((s) => (
                  <tr key={s.id}>
                    <td className="max-w-72">
                      <span className="block truncate font-medium">{s.email}</span>
                      <span className="block truncate text-[11px] text-muted-foreground">
                        {[s.name, s.company, s.country, s.locale.toUpperCase()].filter(Boolean).join(" · ")}
                      </span>
                    </td>
                    <td>
                      <SubscriberStatusBadge status={s.status} />
                    </td>
                    <td className="max-w-48 text-[11px] text-muted-foreground">{s.tags.join(", ") || "—"}</td>
                    <td className="text-[11px] text-muted-foreground" title={s.consentNote ?? undefined}>
                      {s.source}
                    </td>
                    <td className="text-end whitespace-nowrap text-muted-foreground">{relTime(s.createdAt)}</td>
                    {canManage && (
                      <td className="text-end">
                        <SubscriberRowActions s={s} />
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {pages > 1 && (
            <div className="flex items-center justify-end gap-2 border-t pt-3">
              <Button variant="outline" size="sm" asChild={filters.page > 1} disabled={filters.page <= 1}>
                {filters.page > 1 ? <Link href={pageHref(filters.page - 1)}>‹ Previous</Link> : <span>‹ Previous</span>}
              </Button>
              <Button variant="outline" size="sm" asChild={filters.page < pages} disabled={filters.page >= pages}>
                {filters.page < pages ? <Link href={pageHref(filters.page + 1)}>Next ›</Link> : <span>Next ›</span>}
              </Button>
            </div>
          )}
        </>
      )}
      {canManage && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Panel title="Add one person" description="For a buyer who asked you in person or by email.">
            <AddSubscriber />
          </Panel>
          <Panel title="Import a CSV" description="From a spreadsheet, a trade-fair scanner or another email tool.">
            <ImportSubscribers />
          </Panel>
        </div>
      )}
    </>
  );
}
