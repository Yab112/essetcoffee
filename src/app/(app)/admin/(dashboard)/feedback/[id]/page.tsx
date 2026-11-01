import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CalendarDays, Languages, Phone, ThumbsUp, User, Wrench } from "lucide-react";
import { formatDate, ScorePill, SentimentDot, StatusBadge } from "@/components/admin/badges";
import { FeedbackManagePanel } from "@/components/admin/feedback-manage";
import { PageHeader } from "@/components/admin/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { getFeedback, listCategories } from "@/lib/data/feedback";
import { labelFor, RATING_QUESTIONS, RECOMMEND_OPTIONS, RETURN_OPTIONS } from "@/lib/questions";
import { cn } from "@/lib/utils";

export default function FeedbackDetailPage({ params }: PageProps<"/admin/feedback/[id]">) {
  return (
    <>
      <PageHeader title="Response" crumbs={[{ label: "Responses", href: "/admin/feedback" }]}>
        <Button variant="ghost" size="sm" asChild>
          <Link href="/admin/feedback">
            <ArrowLeft /> <span className="hidden sm:inline">Back to list</span>
          </Link>
        </Button>
      </PageHeader>
      <div className="flex-1 mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <Suspense fallback={<DetailSkeleton />}>
          <Detail params={params} />
        </Suspense>
      </div>
    </>
  );
}

async function Detail({ params }: { params: PageProps<"/admin/feedback/[id]">["params"] }) {
  const { id } = await params;
  const [f, categories] = await Promise.all([getFeedback(id), listCategories()]);
  if (!f) notFound();

  const weakest = RATING_QUESTIONS.filter((q) => f[q.key] <= 2);

  return (
    <div className="mx-auto grid max-w-6xl gap-4 lg:grid-cols-3">
      <div className="space-y-4 lg:col-span-2">
        <Card>
          <CardContent className="flex flex-wrap items-center gap-x-6 gap-y-3">
            <div>
              <p className="text-xs text-muted-foreground">Average</p>
              <ScorePill score={f.averageScore} className="text-2xl [&_svg]:size-5" />
            </div>
            <div className="space-y-1">
              <StatusBadge status={f.status} />
              <SentimentDot sentiment={f.sentiment} className="flex text-muted-foreground" />
            </div>
            <dl className="grid flex-1 grid-cols-2 gap-x-4 gap-y-2 text-sm sm:grid-cols-4">
              <Meta icon={User} label="Guest" value={f.guestName || "Anonymous"} />
              <Meta icon={Phone} label="Contact" value={f.contact || "—"} />
              <Meta icon={CalendarDays} label="Visited" value={formatDate(f.visitDate)} />
              <Meta icon={Languages} label="Language" value={f.locale === "am" ? "Amharic" : "English"} />
            </dl>
          </CardContent>
        </Card>

        <div className="grid gap-4 sm:grid-cols-2">
          <Comment icon={Wrench} title="What to improve" text={f.improvements} tone="text-negative" />
          <Comment icon={ThumbsUp} title="What they liked most" text={f.liked} tone="text-positive" />
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Ratings</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {RATING_QUESTIONS.map((q) => {
              const v = f[q.key];
              const tone = v >= 4 ? "bg-positive" : v === 3 ? "bg-neutral" : "bg-negative";
              return (
                <div key={q.key} className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1 sm:grid-cols-[14rem_1fr_auto]">
                  <div className="min-w-0">
                    <p className="truncate text-sm">{q.en}</p>
                    <p className="truncate text-xs text-muted-foreground">{q.am}</p>
                  </div>
                  <span className="text-sm font-semibold tabular-nums sm:order-last">{v}/5</span>
                  <div className="col-span-2 flex gap-1 sm:col-span-1">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <span key={n} className={cn("h-2 flex-1 rounded-full", n <= v ? tone : "bg-muted")} />
                    ))}
                  </div>
                </div>
              );
            })}
            <div className="grid grid-cols-2 gap-3 border-t pt-4 text-sm">
              <div>
                <p className="text-xs text-muted-foreground">Would return</p>
                <p className="font-medium">{labelFor(RETURN_OPTIONS, f.wouldReturn)}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Would recommend</p>
                <p className="font-medium">{labelFor(RECOMMEND_OPTIONS, f.wouldRecommend)}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="space-y-4">
        <FeedbackManagePanel
          feedback={{
            id: f.id,
            status: f.status,
            categoryId: f.categoryId,
            starred: f.starred,
            adminNote: f.adminNote,
          }}
          categories={categories.map(({ id, name, color }) => ({ id, name, color }))}
          weakAreas={weakest.map((q) => q.short)}
        />
        <p className="px-1 text-xs text-muted-foreground">
          Submitted {formatDate(f.createdAt, true)} · Updated {formatDate(f.updatedAt, true)}
        </p>
      </div>
    </div>
  );
}

function Meta({ icon: Icon, label, value }: { icon: React.ComponentType<{ className?: string }>; label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="flex items-center gap-1 text-xs text-muted-foreground">
        <Icon className="size-3" /> {label}
      </dt>
      <dd className="truncate font-medium">{value}</dd>
    </div>
  );
}

function Comment({
  icon: Icon,
  title,
  text,
  tone,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  text: string | null;
  tone: string;
}) {
  return (
    <Card className="gap-3">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-sm">
          <Icon className={cn("size-4", tone)} /> {title}
        </CardTitle>
      </CardHeader>
      <CardContent>
        {text ? (
          <p className="text-sm leading-relaxed whitespace-pre-wrap">{text}</p>
        ) : (
          <p className="text-sm text-muted-foreground italic">No comment</p>
        )}
      </CardContent>
    </Card>
  );
}

function DetailSkeleton() {
  return (
    <div className="mx-auto grid max-w-6xl gap-4 lg:grid-cols-3">
      <div className="space-y-4 lg:col-span-2">
        <Skeleton className="h-28 rounded-xl" />
        <Skeleton className="h-40 rounded-xl" />
        <Skeleton className="h-96 rounded-xl" />
      </div>
      <Skeleton className="h-80 rounded-xl" />
    </div>
  );
}
