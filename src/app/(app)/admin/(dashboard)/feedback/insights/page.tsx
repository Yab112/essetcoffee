import { Suspense } from "react";
import Link from "next/link";
import { ArrowDownRight, ArrowRight, ArrowUpRight, Inbox, MessageSquareText, Repeat, Star, ThumbsUp, TriangleAlert } from "lucide-react";
import { CategoryBadge, ScorePill, StatusBadge, timeAgo } from "@/components/admin/badges";
import { QuestionChart, TrendChart } from "@/components/admin/charts";
import { PageHeader } from "@/components/admin/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { getDashboardStats, type DashboardStats } from "@/lib/data/feedback";
import { cn } from "@/lib/utils";

export const metadata = { title: "Feedback insights" };

export default function FeedbackInsightsPage() {
  return (
    <>
      <PageHeader title="Guest feedback" description="How café guests rate their visit, from the QR questionnaire." crumbs={[{ label: "Guest feedback", href: "/admin/feedback" }]} />
      <div className="mx-auto w-full max-w-7xl flex-1 space-y-4 px-4 py-6 sm:px-6 lg:px-8">
        <Suspense fallback={<DashboardSkeleton />}>
          <Dashboard />
        </Suspense>
      </div>
    </>
  );
}

async function Dashboard() {
  const stats = await getDashboardStats(30);

  if (stats.total === 0) return <EmptyState />;

  const delta = stats.last7 - stats.prev7;
  const focus = [...stats.questions].sort((a, b) => a.avg - b.avg).slice(0, 3);
  const best = [...stats.questions].sort((a, b) => b.avg - a.avg)[0];

  return (
    <>
      <div className="grid grid-cols-2 gap-3 md:gap-4 xl:grid-cols-4">
        <Kpi
          icon={MessageSquareText}
          label="Responses"
          value={stats.total.toLocaleString()}
          hint={
            <span className={cn("inline-flex items-center gap-0.5", delta >= 0 ? "text-positive" : "text-negative")}>
              {delta >= 0 ? <ArrowUpRight className="size-3.5" /> : <ArrowDownRight className="size-3.5" />}
              {stats.last7} this week
            </span>
          }
        />
        <Kpi
          icon={Star}
          label="Avg. satisfaction"
          value={
            <>
              {stats.avgScore.toFixed(2)}
              <span className="text-base font-normal text-muted-foreground">/5</span>
            </>
          }
          hint={<>Overall question: {stats.avgOverall.toFixed(2)}</>}
        />
        <Kpi icon={Repeat} label="Would return" value={`${Math.round(stats.returnRate * 100)}%`} hint="answered “Yes”" />
        <Kpi icon={ThumbsUp} label="Would recommend" value={`${Math.round(stats.recommendRate * 100)}%`} hint="answered “Yes”" />
      </div>

      {stats.newCount > 0 && (
        <Link
          href="/admin/feedback?status=new"
          className="group flex items-center gap-3 rounded-xl border border-primary/20 bg-primary/5 px-4 py-3 text-sm transition-colors hover:bg-primary/10"
        >
          <Inbox className="size-4 shrink-0 text-primary" />
          <span className="min-w-0 flex-1">
            <span className="font-semibold">{stats.newCount} new</span>{" "}
            <span className="text-muted-foreground">response{stats.newCount === 1 ? "" : "s"} waiting for review</span>
          </span>
          <ArrowRight className="size-4 text-primary transition-transform group-hover:translate-x-0.5" />
        </Link>
      )}

      <div className="grid gap-4 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardHeader>
            <CardTitle>Score by question</CardTitle>
            <CardDescription>Average rating for each item on the questionnaire</CardDescription>
          </CardHeader>
          <CardContent>
            <QuestionChart data={stats.questions} />
          </CardContent>
        </Card>

        <div className="grid gap-4 lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TriangleAlert className="size-4 text-neutral" /> Focus areas
              </CardTitle>
              <CardDescription>Lowest-rated parts of the experience</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {focus.map((q) => (
                <ScoreRow key={q.key} label={q.label} value={q.avg} />
              ))}
              {best && (
                <p className="border-t pt-3 text-xs text-muted-foreground">
                  Strongest: <span className="font-medium text-foreground">{best.label}</span> ({best.avg.toFixed(1)})
                </p>
              )}
            </CardContent>
          </Card>

          <SentimentCard sentiment={stats.sentiment} />
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardHeader>
            <CardTitle>Responses over time</CardTitle>
            <CardDescription>Last 30 days</CardDescription>
          </CardHeader>
          <CardContent>
            <TrendChart data={stats.trend} />
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>By category</CardTitle>
            <CardDescription>How feedback has been sorted</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {stats.byCategory.map((c) => {
              const pct = (c.count / stats.total) * 100;
              return (
                <div key={c.name} className="space-y-1.5">
                  <div className="flex items-center justify-between text-sm">
                    <span className="flex items-center gap-2 truncate">
                      <span className="size-2.5 shrink-0 rounded-full" style={{ background: c.color }} />
                      {c.name}
                    </span>
                    <span className="text-muted-foreground tabular-nums">{c.count}</span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                    <div className="h-full rounded-full" style={{ width: `${pct}%`, background: c.color }} />
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Latest feedback</CardTitle>
          <CardDescription>Most recent responses from guests</CardDescription>
          <CardAction>
            <Button variant="outline" size="sm" asChild>
              <Link href="/admin/feedback">
                View all <ArrowRight />
              </Link>
            </Button>
          </CardAction>
        </CardHeader>
        <CardContent className="px-2 sm:px-4">
          <ul className="divide-y">
            {stats.recent.map((f) => (
              <li key={f.id}>
                <Link
                  href={`/admin/feedback/${f.id}`}
                  className="flex items-start gap-3 rounded-lg px-2 py-3 transition-colors hover:bg-muted/60"
                >
                  <ScorePill score={f.averageScore} className="mt-0.5 w-12 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-1 text-sm">
                      {f.improvements || f.liked || <span className="text-muted-foreground italic">No written comment</span>}
                    </p>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                      <span>{f.guestName || "Anonymous"}</span>
                      <span>·</span>
                      <span>{timeAgo(f.createdAt)}</span>
                      {f.category && <CategoryBadge category={f.category} />}
                    </div>
                  </div>
                  <StatusBadge status={f.status} className="hidden sm:inline-flex" />
                </Link>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </>
  );
}

function Kpi({
  icon: Icon,
  label,
  value,
  hint,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: React.ReactNode;
  hint?: React.ReactNode;
}) {
  return (
    <Card className="gap-2 py-4">
      <CardHeader className="px-4">
        <CardDescription className="flex items-center gap-2 text-xs sm:text-sm">
          <Icon className="size-4 text-primary" />
          {label}
        </CardDescription>
      </CardHeader>
      <CardContent className="px-4">
        <p className="font-heading text-2xl font-semibold tabular-nums sm:text-3xl">{value}</p>
        {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
      </CardContent>
    </Card>
  );
}

function ScoreRow({ label, value }: { label: string; value: number }) {
  const tone = value >= 4 ? "bg-positive" : value >= 3 ? "bg-neutral" : "bg-negative";
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2 text-sm">
        <span className="truncate">{label}</span>
        <span className="font-semibold tabular-nums">{value.toFixed(1)}</span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-muted">
        <div className={cn("h-full rounded-full", tone)} style={{ width: `${(value / 5) * 100}%` }} />
      </div>
    </div>
  );
}

function SentimentCard({ sentiment }: { sentiment: DashboardStats["sentiment"] }) {
  const total = sentiment.positive + sentiment.neutral + sentiment.negative || 1;
  const parts = [
    { key: "positive", label: "Positive", value: sentiment.positive, cls: "bg-positive" },
    { key: "neutral", label: "Neutral", value: sentiment.neutral, cls: "bg-neutral" },
    { key: "negative", label: "Negative", value: sentiment.negative, cls: "bg-negative" },
  ];
  return (
    <Card>
      <CardHeader>
        <CardTitle>Sentiment</CardTitle>
        <CardDescription>Based on each guest&apos;s average rating</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex h-3 gap-0.5 overflow-hidden rounded-full">
          {parts.map((p) =>
            p.value ? <div key={p.key} className={p.cls} style={{ width: `${(p.value / total) * 100}%` }} /> : null,
          )}
        </div>
        <div className="grid grid-cols-3 gap-2">
          {parts.map((p) => (
            <Link key={p.key} href={`/admin/feedback?sentiment=${p.key}`} className="rounded-lg p-1 hover:bg-muted/60">
              <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <span className={cn("size-2 rounded-full", p.cls)} />
                {p.label}
              </span>
              <span className="text-lg font-semibold tabular-nums">{Math.round((p.value / total) * 100)}%</span>
            </Link>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed px-6 py-20 text-center">
      <span className="mb-4 flex size-12 items-center justify-center rounded-full bg-muted">
        <Inbox className="size-6 text-muted-foreground" />
      </span>
      <h2 className="font-heading text-xl font-semibold">No feedback yet</h2>
      <p className="mt-1 max-w-sm text-sm text-muted-foreground">
        Share the guest form link or print a QR code for your tables. Responses will show up here.
      </p>
      <Button asChild className="mt-6">
        <a href="/feedback" target="_blank" rel="noreferrer">
          Open guest form
        </a>
      </Button>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <>
      <div className="grid grid-cols-2 gap-3 md:gap-4 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-28 rounded-xl" />
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-5">
        <Skeleton className="h-96 rounded-xl lg:col-span-3" />
        <Skeleton className="h-96 rounded-xl lg:col-span-2" />
      </div>
    </>
  );
}
