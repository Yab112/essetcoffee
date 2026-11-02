import Link from "next/link";
import { Suspense } from "react";
import { amFor } from "@/components/admin/content-bits";
import { InquiryStatusBadge, KIND_LABELS, STATUS_LABELS } from "@/components/admin/inquiry-bits";
import { Notice, Panel, relTime, Stat, StatStrip } from "@/components/admin/kit";
import { PageBody, PageHeader } from "@/components/admin/page-header";
import { Button } from "@/components/ui/button";
import { StatStripSkeleton, TableSkeleton } from "@/components/admin/skeletons";
import { adminOverview } from "@/lib/data/admin-content";
import { cn } from "@/lib/utils";

export const metadata = { title: "Overview" };

export default function OverviewPage() {
  return (
    <>
      <PageHeader title="Overview" am={amFor("/admin")} description="Buyers, the website and guest feedback in one place.">
        <Button variant="outline" size="sm" asChild>
          <Link href="/admin/coffees/new">New coffee</Link>
        </Button>
      </PageHeader>
      <PageBody>
        <Suspense fallback={<OverviewSkeleton />}>
          <Overview />
        </Suspense>
      </PageBody>
    </>
  );
}

async function Overview() {
  const o = await adminOverview();
  const delta = o.last30 - o.prev30;
  const maxPipe = Math.max(1, ...o.pipeline.map((p) => p.n));
  const maxCountry = Math.max(1, ...o.byCountry.map((c) => c.n));
  const kindTotal = o.byKind.reduce((a, k) => a + k.n, 0) || 1;

  return (
    <div className="space-y-8">
      {o.newInquiries > 0 && (
        <Notice tone="warning">
          <strong>{o.newInquiries}</strong> new buyer {o.newInquiries === 1 ? "request is" : "requests are"} waiting for a reply.{" "}
          <Link href="/admin/inquiries?status=new" className="font-semibold underline">
            Open {o.newInquiries === 1 ? "it" : "them"}
          </Link>
        </Notice>
      )}

      <StatStrip>
        <Stat
          label="Requests · 30 days"
          value={<FigureLink href="/admin/inquiries">{o.last30}</FigureLink>}
          hint={delta === 0 ? "Same as the 30 days before" : `${delta > 0 ? "+" : ""}${delta} vs previous 30 days`}
        />
        <Stat label="Open pipeline" value={<FigureLink href="/admin/inquiries?status=open">{o.open}</FigureLink>} hint={`${o.won} won all-time`} />
        <Stat label="Lots on offer" value={<FigureLink href="/admin/coffees">{o.lotsAvailable}</FigureLink>} hint={`${o.lots} published in total`} />
        <Stat
          label="Guest rating · 30 days"
          attention={o.feedback.fresh > 0}
          value={
            <FigureLink href="/admin/feedback/insights">
              {o.feedback.n ? o.feedback.avg.toFixed(2) : "—"}
              {o.feedback.n > 0 && <span className="text-sm font-normal text-muted-foreground">/5</span>}
            </FigureLink>
          }
          hint={`${o.feedback.n} responses · ${o.feedback.fresh} unread`}
        />
      </StatStrip>

      <div className="grid gap-8 lg:grid-cols-3">
        <section className="lg:col-span-2">
          <SectionHead title="Latest requests" href="/admin/inquiries" link="All requests" />
          {o.recent.length === 0 ? (
            <p className="border-t py-8 text-center text-xs text-muted-foreground">
              No requests yet. They’ll appear here as soon as a buyer uses the sample or contact form.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Buyer</th>
                    <th className="hidden sm:table-cell">Asked for</th>
                    <th>Status</th>
                    <th className="hidden text-end sm:table-cell">Received</th>
                  </tr>
                </thead>
                <tbody>
                  {o.recent.map((r) => (
                    <tr key={r.id}>
                      <td className="max-w-64">
                        <Link href={`/admin/inquiries/${r.id}`} className="block truncate font-medium text-primary hover:underline">
                          {r.name}
                        </Link>
                        {r.company && <span className="block truncate text-[11px] text-muted-foreground">{r.company}</span>}
                      </td>
                      <td className="hidden text-muted-foreground sm:table-cell">
                        {KIND_LABELS[r.kind] ?? r.kind}
                        {r.country ? ` · ${r.country}` : ""}
                        {r.lots.length > 0 && <span className="block truncate font-mono text-[11px]">{r.lots.join(", ")}</span>}
                      </td>
                      <td>
                        <InquiryStatusBadge status={r.status} />
                      </td>
                      <td className="hidden text-end whitespace-nowrap text-muted-foreground sm:table-cell">{relTime(r.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section>
          <SectionHead title="Pipeline" href="/admin/inquiries?status=open" link="Open requests" />
          <ul className="border-t">
            {o.pipeline.map((p) => (
              <li key={p.status} className="border-b">
                <Link href={`/admin/inquiries?status=${p.status}`} className="group block py-2">
                  <span className="flex justify-between">
                    <span className="group-hover:underline">{STATUS_LABELS[p.status] ?? p.status}</span>
                    <span className="font-semibold tabular-nums">{p.n}</span>
                  </span>
                  <Bar pct={(p.n / maxPipe) * 100} className={p.status === "won" ? "bg-positive" : "bg-primary"} />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Panel title="Where requests come from" description="Last 12 months">
          {o.byCountry.length === 0 ? (
            <Empty />
          ) : (
            <ul className="space-y-2.5">
              {o.byCountry.map((c) => (
                <li key={c.country}>
                  <span className="flex justify-between">
                    <span>{c.country}</span>
                    <span className="tabular-nums text-muted-foreground">{c.n}</span>
                  </span>
                  <Bar pct={(c.n / maxCountry) * 100} className="bg-chart-4" />
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="What buyers ask for" description="Last 90 days">
          {o.byKind.length === 0 ? (
            <Empty />
          ) : (
            <table className="admin-table">
              <tbody>
                {o.byKind.map((k) => (
                  <tr key={k.kind}>
                    <td>{KIND_LABELS[k.kind] ?? k.kind}</td>
                    <td className="text-end tabular-nums text-muted-foreground">{k.n}</td>
                    <td className="w-14 text-end font-semibold tabular-nums">{Math.round((k.n / kindTotal) * 100)}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Panel>

        <Panel title="Website" description="Keep the offer fresh — buyers notice.">
          <ul className="-my-2 divide-y">
            <QuickLink href="/admin/coffees/new">Add a new lot</QuickLink>
            <QuickLink href="/admin/journal/new">Post news or an exhibition · {o.posts} live</QuickLink>
            <QuickLink href="/admin/settings">Update contact details and offices</QuickLink>
            <QuickLink href="/admin/feedback/qr">Print the guest feedback QR code</QuickLink>
          </ul>
        </Panel>
      </div>
    </div>
  );
}

function FigureLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="hover:text-primary hover:underline">
      {children}
    </Link>
  );
}

function SectionHead({ title, href, link }: { title: string; href: string; link: string }) {
  return (
    <div className="mb-2 flex items-baseline justify-between gap-4">
      <h2 className="text-sm font-semibold">{title}</h2>
      <Link href={href} className="text-xs font-semibold text-primary hover:underline">
        {link} ›
      </Link>
    </div>
  );
}

function Bar({ pct, className }: { pct: number; className: string }) {
  return (
    <span className="mt-1 block h-1 bg-muted">
      <span className={cn("block h-full", className)} style={{ width: `${pct}%` }} />
    </span>
  );
}

function QuickLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <li>
      <Link href={href} className="flex items-center justify-between gap-3 py-2 text-primary hover:underline">
        <span>{children}</span>
        <span aria-hidden>›</span>
      </Link>
    </li>
  );
}

function Empty() {
  return <p className="py-6 text-center text-xs text-muted-foreground">Nothing yet.</p>;
}

function OverviewSkeleton() {
  return (
    <div className="space-y-8">
      <StatStripSkeleton />
      <div className="grid gap-8 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <TableSkeleton rows={6} cols={4} />
        </div>
        <TableSkeleton rows={5} cols={2} />
      </div>
    </div>
  );
}
