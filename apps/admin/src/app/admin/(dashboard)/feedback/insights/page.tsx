import { Suspense } from "react";
import Link from "next/link";
import { CategoryBadge, ScorePill, StatusBadge, timeAgo } from "@/components/admin/badges";
import { QuestionChart, TrendChart } from "@/components/admin/charts";
import { amFor } from "@/components/admin/content-bits";
import { EmptyState, Notice, Panel, Stat, StatStrip } from "@/components/admin/kit";
import { PageBody, PageHeader } from "@/components/admin/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { getDashboardStats, type DashboardStats } from "@/lib/data/feedback";
import { cn } from "@/lib/utils";
import { siteUrl } from "@/lib/site-url";

export const metadata = { title: "Feedback insights" };

export default function FeedbackInsightsPage() {
  return (
    <>
      <PageHeader title="Insights" am={amFor("/admin/feedback/insights")} description="How café guests rate their visit, from the QR questionnaire. Last 30 days." />
      <PageBody className="space-y-8">
        <Suspense fallback={<DashboardSkeleton />}>
          <Dashboard />
        </Suspense>
      </PageBody>
    </>
  );
}

async function Dashboard() {
  const stats = await getDashboardStats(30);

  if (stats.total === 0)
    return (
      <EmptyState title="No feedback yet">
        <p>Share the guest form link or print a QR code for your tables. Responses will show up here.</p>
        <a href={siteUrl("/feedback")} target="_blank" rel="noreferrer" className="mt-3 inline-block font-semibold text-primary hover:underline">
          Open guest form ↗
        </a>
      </EmptyState>
    );

  const delta = stats.last7 - stats.prev7;
  const focus = [...stats.questions].sort((a, b) => a.avg - b.avg).slice(0, 3);
  const best = [...stats.questions].sort((a, b) => b.avg - a.avg)[0];

  return (
    <>
      {stats.newCount > 0 && (
        <Notice tone="warning">
          <strong>{stats.newCount} new</strong> response{stats.newCount === 1 ? "" : "s"} waiting for review.{" "}
          <Link href="/admin/feedback?status=new" className="font-semibold underline">
            Review
          </Link>
        </Notice>
      )}

      <StatStrip>
        <Stat
          label="Responses"
          value={stats.total.toLocaleString()}
          hint={
            <span className={cn(delta > 0 ? "text-positive" : delta < 0 ? "text-negative" : "")}>
              {stats.last7} this week ({delta >= 0 ? "+" : ""}
              {delta} vs last week)
            </span>
          }
        />
        <Stat
          label="Avg. satisfaction"
          value={
            <>
              {stats.avgScore.toFixed(2)}
              <span className="text-sm font-normal text-muted-foreground">/5</span>
            </>
          }
          hint={<>Overall question: {stats.avgOverall.toFixed(2)}</>}
        />
        <Stat label="Would return" value={`${Math.round(stats.returnRate * 100)}%`} hint="answered “Yes”" />
        <Stat label="Would recommend" value={`${Math.round(stats.recommendRate * 100)}%`} hint="answered “Yes”" />
      </StatStrip>

      <div className="grid gap-6 lg:grid-cols-5">
        <Panel title="Score by question" description="Average rating for each item on the questionnaire" className="lg:col-span-3">
          <QuestionChart data={stats.questions} />
        </Panel>

        <div className="grid gap-6 lg:col-span-2">
          <Panel title="Focus areas" description="Lowest-rated parts of the experience">
            <div className="space-y-3">
              {focus.map((q) => (
                <ScoreRow key={q.key} label={q.label} value={q.avg} />
              ))}
              {best && (
                <p className="border-t pt-3 text-xs text-muted-foreground">
                  Strongest: <span className="font-medium text-foreground">{best.label}</span> ({best.avg.toFixed(1)})
                </p>
              )}
            </div>
          </Panel>

          <SentimentPanel sentiment={stats.sentiment} />
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        <Panel title="Responses over time" description="Last 30 days" className="lg:col-span-3">
          <TrendChart data={stats.trend} />
        </Panel>

        <Panel title="By category" description="How feedback has been sorted" className="lg:col-span-2">
          <div className="space-y-3">
            {stats.byCategory.map((c) => {
              const pct = (c.count / stats.total) * 100;
              return (
                <div key={c.name}>
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-2 truncate">
                      <span aria-hidden className="size-2.5 shrink-0" style={{ background: c.color }} />
                      {c.name}
                    </span>
                    <span className="text-muted-foreground tabular-nums">{c.count}</span>
                  </div>
                  <div className="mt-1 h-1 bg-muted">
                    <div className="h-full" style={{ width: `${pct}%`, background: c.color }} />
                  </div>
                </div>
              );
            })}
          </div>
        </Panel>
      </div>

      {stats.byBranch.some((b) => b.name) && <BranchPanel rows={stats.byBranch} total={stats.total} />}

      <section>
        <div className="mb-2 flex items-baseline justify-between gap-4">
          <h2 className="text-sm font-semibold">Latest feedback</h2>
          <Link href="/admin/feedback" className="text-xs font-semibold text-primary hover:underline">
            All responses ›
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="admin-table">
            <thead>
              <tr>
                <th className="w-16">Score</th>
                <th>Comment</th>
                <th>Category</th>
                <th>Status</th>
                <th className="text-end">Received</th>
              </tr>
            </thead>
            <tbody>
              {stats.recent.map((f) => (
                <tr key={f.id}>
                  <td>
                    <ScorePill score={f.averageScore} />
                  </td>
                  <td className="max-w-0 min-w-48">
                    <Link href={`/admin/feedback/${f.id}`} className="line-clamp-1 text-primary hover:underline">
                      {f.improvements || f.liked || <span className="italic">No written comment</span>}
                    </Link>
                    <span className="block text-[11px] text-muted-foreground">{f.guestName || "Anonymous"}</span>
                  </td>
                  <td>
                    <CategoryBadge category={f.category} />
                  </td>
                  <td>
                    <StatusBadge status={f.status} />
                  </td>
                  <td className="text-end whitespace-nowrap text-muted-foreground">{timeAgo(f.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}

function BranchPanel({ rows, total }: { rows: DashboardStats["byBranch"]; total: number }) {
  return (
    <Panel title="By branch" description="From the table QR codes. Archived responses are left out.">
      <div className="overflow-x-auto">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Branch</th>
              <th className="w-28 text-end">Responses</th>
              <th className="w-20 text-end">Share</th>
              <th className="w-28 text-end">Avg. score</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((b) => {
              // A deleted branch can't be filtered by any more; "No table code" can.
              const href = b.id ? `/admin/feedback?branch=${b.id}` : !b.name ? "/admin/feedback?branch=none" : null;
              const label = b.name ?? "No table code";
              return (
                <tr key={`${b.id}:${b.name}`}>
                  <td>
                    {href ? (
                      <Link href={href} className="text-primary hover:underline">
                        {label}
                      </Link>
                    ) : (
                      <span className="text-muted-foreground italic" title="Deleted since">
                        {label}
                      </span>
                    )}
                  </td>
                  <td className="text-end tabular-nums">{b.count}</td>
                  <td className="text-end text-muted-foreground tabular-nums">{Math.round((b.count / (total || 1)) * 100)}%</td>
                  <td className="text-end">
                    <ScorePill score={b.avg} />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}

function ScoreRow({ label, value }: { label: string; value: number }) {
  const tone = value >= 4 ? "bg-positive" : value >= 3 ? "bg-neutral" : "bg-negative";
  return (
    <div>
      <div className="flex items-center justify-between gap-2">
        <span className="truncate">{label}</span>
        <span className="font-semibold tabular-nums">{value.toFixed(1)}</span>
      </div>
      <div className="mt-1 h-1 bg-muted">
        <div className={cn("h-full", tone)} style={{ width: `${(value / 5) * 100}%` }} />
      </div>
    </div>
  );
}

function SentimentPanel({ sentiment }: { sentiment: DashboardStats["sentiment"] }) {
  const total = sentiment.positive + sentiment.neutral + sentiment.negative || 1;
  const parts = [
    { key: "positive", label: "Positive", value: sentiment.positive, cls: "bg-positive" },
    { key: "neutral", label: "Neutral", value: sentiment.neutral, cls: "bg-neutral" },
    { key: "negative", label: "Negative", value: sentiment.negative, cls: "bg-negative" },
  ];
  return (
    <Panel title="Sentiment" description="Based on each guest’s average rating">
      <div className="flex h-2 gap-px">
        {parts.map((p) => (p.value ? <div key={p.key} className={p.cls} style={{ width: `${(p.value / total) * 100}%` }} /> : null))}
      </div>
      <div className="mt-3 grid grid-cols-3 gap-2">
        {parts.map((p) => (
          <Link key={p.key} href={`/admin/feedback?sentiment=${p.key}`} className="group">
            <span className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
              <span aria-hidden className={cn("size-2", p.cls)} />
              {p.label}
            </span>
            <span className="text-lg font-semibold tabular-nums group-hover:underline">{Math.round((p.value / total) * 100)}%</span>
          </Link>
        ))}
      </div>
    </Panel>
  );
}

function DashboardSkeleton() {
  return (
    <>
      <Skeleton className="h-20" />
      <div className="grid gap-6 lg:grid-cols-5">
        <Skeleton className="h-96 lg:col-span-3" />
        <Skeleton className="h-96 lg:col-span-2" />
      </div>
    </>
  );
}
