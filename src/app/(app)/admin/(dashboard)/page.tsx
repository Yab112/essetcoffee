import Link from "next/link";
import { Suspense } from "react";
import { ArrowRight, BookOpen, Coffee, Inbox, MessageSquareText, Plus, Trophy } from "lucide-react";
import { timeAgo } from "@/components/admin/badges";
import { PageBody, PageHeader } from "@/components/admin/page-header";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { adminOverview } from "@/lib/data/admin-content";
import { cn } from "@/lib/utils";

export const metadata = { title: "Overview" };

const KIND_LABEL: Record<string, string> = { sample: "Samples", quote: "Price offer", contact: "Question", meeting: "Call" };
const STATUS_LABEL: Record<string, string> = {
  new: "New",
  contacted: "Contacted",
  samples_sent: "Samples sent",
  negotiating: "Negotiating",
  won: "Won",
  lost: "Lost",
  archived: "Archived",
};

export default function OverviewPage() {
  return (
    <>
      <PageHeader title="Overview" description="Buyers, the website and guest feedback in one place.">
        <Button variant="outline" asChild>
          <Link href="/admin/coffees/new">
            <Plus /> New coffee
          </Link>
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
    <div className="space-y-6">
      {o.newInquiries > 0 && (
        <Link
          href="/admin/inquiries?status=new"
          className="flex items-center gap-3 rounded-lg border border-primary/20 bg-primary px-4 py-3 text-sm text-primary-foreground transition-opacity hover:opacity-95"
        >
          <Inbox className="size-4" />
          <span>
            <strong>{o.newInquiries}</strong> new buyer {o.newInquiries === 1 ? "request" : "requests"} waiting for a reply
          </span>
          <ArrowRight className="ms-auto size-4" />
        </Link>
      )}

      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <Kpi
          icon={Inbox}
          label="Requests · 30 days"
          value={o.last30}
          sub={
            <span className={cn(delta > 0 ? "text-positive" : delta < 0 ? "text-negative" : "")}>
              {delta === 0 ? "Same as the 30 days before" : `${delta > 0 ? "+" : ""}${delta} vs previous 30 days`}
            </span>
          }
          href="/admin/inquiries"
        />
        <Kpi icon={Trophy} label="Open pipeline" value={o.open} sub={`${o.won} won all-time`} href="/admin/inquiries?status=open" />
        <Kpi icon={Coffee} label="Lots on offer" value={o.lotsAvailable} sub={`${o.lots} published in total`} href="/admin/coffees" />
        <Kpi
          icon={MessageSquareText}
          label="Guest rating · 30 days"
          value={o.feedback.n ? o.feedback.avg.toFixed(2) : "—"}
          suffix={o.feedback.n ? "/5" : undefined}
          sub={`${o.feedback.n} responses · ${o.feedback.fresh} unread`}
          href="/admin/feedback/insights"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card title="Latest requests" action={<CardLink href="/admin/inquiries">All requests</CardLink>} className="lg:col-span-2">
          {o.recent.length === 0 ? (
            <p className="px-5 py-10 text-center text-sm text-muted-foreground">
              No requests yet. They’ll appear here as soon as a buyer uses the sample or contact form.
            </p>
          ) : (
            <ul className="divide-y">
              {o.recent.map((r) => (
                <li key={r.id}>
                  <Link href={`/admin/inquiries/${r.id}`} className="flex items-center gap-4 px-5 py-3.5 hover:bg-muted/40">
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-secondary text-xs font-bold text-secondary-foreground">
                      {r.name
                        .split(/\s+/)
                        .slice(0, 2)
                        .map((s) => s[0])
                        .join("")
                        .toUpperCase()}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2">
                        <span className="truncate text-sm font-medium">{r.name}</span>
                        {r.company && <span className="truncate text-xs text-muted-foreground">· {r.company}</span>}
                      </span>
                      <span className="mt-0.5 block truncate text-xs text-muted-foreground">
                        {KIND_LABEL[r.kind]}
                        {r.country ? ` · ${r.country}` : ""}
                        {r.lots.length ? ` · ${r.lots.join(", ")}` : ""}
                      </span>
                    </span>
                    <span className="hidden text-xs text-muted-foreground sm:block">{STATUS_LABEL[r.status]}</span>
                    <span className="w-16 text-end text-xs text-muted-foreground">{timeAgo(new Date(r.createdAt))}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card title="Pipeline" action={<CardLink href="/admin/inquiries?status=open">Open</CardLink>}>
          <ul className="space-y-3.5 p-5">
            {o.pipeline.map((p) => (
              <li key={p.status}>
                <Link href={`/admin/inquiries?status=${p.status}`} className="group block">
                  <div className="flex justify-between text-sm">
                    <span className="group-hover:underline">{STATUS_LABEL[p.status]}</span>
                    <span className="font-semibold tabular-nums">{p.n}</span>
                  </div>
                  <div className="mt-1.5 h-1.5 rounded-full bg-muted">
                    <div
                      className={cn("h-full rounded-full", p.status === "won" ? "bg-positive" : "bg-primary")}
                      style={{ width: `${(p.n / maxPipe) * 100}%` }}
                    />
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card title="Where requests come from" description="Last 12 months">
          {o.byCountry.length === 0 ? (
            <Empty />
          ) : (
            <ul className="space-y-3 p-5">
              {o.byCountry.map((c) => (
                <li key={c.country} className="text-sm">
                  <div className="flex justify-between">
                    <span>{c.country}</span>
                    <span className="tabular-nums text-muted-foreground">{c.n}</span>
                  </div>
                  <div className="mt-1.5 h-1.5 rounded-full bg-muted">
                    <div className="h-full rounded-full bg-chart-4" style={{ width: `${(c.n / maxCountry) * 100}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card title="What buyers ask for" description="Last 90 days">
          {o.byKind.length === 0 ? (
            <Empty />
          ) : (
            <div className="p-5">
              <div className="flex h-2.5 overflow-hidden rounded-full bg-muted">
                {o.byKind.map((k, i) => (
                  <div key={k.kind} className={KIND_BAR[i % KIND_BAR.length]} style={{ width: `${(k.n / kindTotal) * 100}%` }} />
                ))}
              </div>
              <ul className="mt-5 grid grid-cols-2 gap-4">
                {o.byKind.map((k, i) => (
                  <li key={k.kind}>
                    <span className="flex items-center gap-2 text-xs text-muted-foreground">
                      <span className={cn("size-2 rounded-full", KIND_BAR[i % KIND_BAR.length])} />
                      {KIND_LABEL[k.kind]}
                    </span>
                    <span className="mt-1 block text-xl font-bold tabular-nums">{Math.round((k.n / kindTotal) * 100)}%</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </Card>

        <Card title="Website" description="Keep the offer fresh — buyers notice">
          <ul className="divide-y text-sm">
            <QuickLink href="/admin/coffees/new" icon={Coffee} label="Add a new lot" />
            <QuickLink href="/admin/journal/new" icon={BookOpen} label={`Post news or an exhibition · ${o.posts} live`} />
            <QuickLink href="/admin/settings" icon={Inbox} label="Update contact details & offices" />
            <QuickLink href="/admin/feedback/qr" icon={MessageSquareText} label="Print the guest feedback QR code" />
          </ul>
        </Card>
      </div>
    </div>
  );
}

const KIND_BAR = ["bg-primary", "bg-chart-2", "bg-chart-4", "bg-chart-3"];

function Kpi({
  icon: Icon,
  label,
  value,
  suffix,
  sub,
  href,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: React.ReactNode;
  suffix?: string;
  sub: React.ReactNode;
  href: string;
}) {
  return (
    <Link href={href} className="group rounded-lg border bg-card p-5 transition-colors hover:border-primary/30">
      <span className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
        <Icon className="size-4" />
        {label}
      </span>
      <span className="mt-3 block text-3xl font-bold tracking-tight tabular-nums">
        {value}
        {suffix && <span className="text-base font-medium text-muted-foreground">{suffix}</span>}
      </span>
      <span className="mt-1 block text-xs text-muted-foreground">{sub}</span>
    </Link>
  );
}

function Card({
  title,
  description,
  action,
  className,
  children,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <section className={cn("overflow-hidden rounded-lg border bg-card", className)}>
      <header className="flex items-center justify-between gap-4 border-b px-5 py-3.5">
        <div>
          <h2 className="text-sm font-semibold">{title}</h2>
          {description && <p className="text-xs text-muted-foreground">{description}</p>}
        </div>
        {action}
      </header>
      {children}
    </section>
  );
}

function CardLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="flex items-center gap-1 text-xs font-medium text-primary hover:underline">
      {children} <ArrowRight className="size-3" />
    </Link>
  );
}

function QuickLink({ href, icon: Icon, label }: { href: string; icon: React.ComponentType<{ className?: string }>; label: string }) {
  return (
    <li>
      <Link href={href} className="flex items-center gap-3 px-5 py-3.5 hover:bg-muted/40">
        <Icon className="size-4 text-muted-foreground" />
        <span className="flex-1">{label}</span>
        <ArrowRight className="size-3.5 text-muted-foreground" />
      </Link>
    </li>
  );
}

function Empty() {
  return <p className="px-5 py-10 text-center text-sm text-muted-foreground">Nothing yet.</p>;
}

function OverviewSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-32" />
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-3">
        <Skeleton className="h-80 lg:col-span-2" />
        <Skeleton className="h-80" />
      </div>
    </div>
  );
}
