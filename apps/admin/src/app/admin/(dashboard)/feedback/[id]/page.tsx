import { Suspense } from "react";
import { notFound } from "next/navigation";
import { formatDate, ScorePill, SentimentDot, StatusBadge } from "@/components/admin/badges";
import { FeedbackManagePanel } from "@/components/admin/feedback-manage";
import { Panel } from "@/components/admin/kit";
import { PageBody, PageHeader } from "@/components/admin/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { getFeedback, listCategories } from "@/lib/data/feedback";
import { labelFor, RATING_QUESTIONS, RECOMMEND_OPTIONS, RETURN_OPTIONS, VISIT_OPTIONS } from "@eset/shared/questions";
import { tableName } from "@eset/shared/locations";
import { cn } from "@/lib/utils";

export const metadata = { title: "Response" };

export default function FeedbackDetailPage({ params }: PageProps<"/admin/feedback/[id]">) {
  return (
    <>
      <PageHeader title="Response" crumbs={[{ label: "Responses", href: "/admin/feedback" }]} />
      <PageBody>
        <Suspense fallback={<DetailSkeleton />}>
          <Detail params={params} />
        </Suspense>
      </PageBody>
    </>
  );
}

async function Detail({ params }: { params: PageProps<"/admin/feedback/[id]">["params"] }) {
  const { id } = await params;
  const [f, categories] = await Promise.all([getFeedback(id), listCategories()]);
  if (!f) notFound();

  const weakest = RATING_QUESTIONS.filter((q) => f[q.key] <= 2);

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <div className="min-w-0 space-y-6">
        <div className="flex flex-wrap items-end gap-x-8 gap-y-4 border-y py-4">
          <div>
            <p className="text-[11px] text-muted-foreground">Average</p>
            <ScorePill score={f.averageScore} className="mt-1 text-xl" />
          </div>
          <div className="space-y-1">
            <StatusBadge status={f.status} />
            <SentimentDot sentiment={f.sentiment} className="flex text-muted-foreground" />
          </div>
          <dl className="grid flex-1 grid-cols-2 gap-x-6 gap-y-2 sm:grid-cols-4">
            <Meta label="Guest" value={f.guestName || "Anonymous"} />
            <Meta label="Contact" value={f.contact || "—"} />
            <Meta label="Visited" value={formatDate(f.visitDate)} />
            <Meta label="Language" value={f.locale === "am" ? "Amharic" : "English"} />
            <Meta label="Visit type" value={f.visitType ? labelFor(VISIT_OPTIONS, f.visitType) : "—"} />
            <Meta label="Table" value={(f.table?.label ?? f.tableLabel) ? tableName(f.table?.label ?? f.tableLabel!, null) : "No table code"} />
            <Meta label="Room" value={f.area?.name ?? f.areaName ?? "—"} />
            <Meta label="Branch" value={f.branch?.name ?? f.branchName ?? "—"} />
          </dl>
        </div>

        <div className="grid gap-6 sm:grid-cols-2">
          <Comment title="What to improve" text={f.improvements} />
          <Comment title="What they liked most" text={f.liked} />
        </div>

        <Panel title="Ratings">
          <div className="space-y-3">
            {RATING_QUESTIONS.map((q) => {
              const v = f[q.key];
              const tone = v >= 4 ? "bg-positive" : v === 3 ? "bg-neutral" : "bg-negative";
              return (
                <div key={q.key} className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1 sm:grid-cols-[14rem_1fr_auto]">
                  <div className="min-w-0">
                    <p className="truncate">{q.en}</p>
                    <p className="truncate text-[11px] text-muted-foreground">{q.am}</p>
                  </div>
                  <span className="font-semibold tabular-nums sm:order-last">{v}/5</span>
                  <div className="col-span-2 flex gap-0.5 sm:col-span-1">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <span key={n} className={cn("h-1.5 flex-1", n <= v ? tone : "bg-muted")} />
                    ))}
                  </div>
                </div>
              );
            })}
            <div className="grid grid-cols-2 gap-3 border-t pt-3">
              <div>
                <p className="text-[11px] text-muted-foreground">Would return</p>
                <p className="font-medium">{labelFor(RETURN_OPTIONS, f.wouldReturn)}</p>
              </div>
              <div>
                <p className="text-[11px] text-muted-foreground">Would recommend</p>
                <p className="font-medium">{labelFor(RECOMMEND_OPTIONS, f.wouldRecommend)}</p>
              </div>
            </div>
          </div>
        </Panel>
      </div>

      <div className="space-y-3 lg:sticky lg:top-28 lg:self-start">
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
        <p className="text-[11px] text-muted-foreground">
          Submitted {formatDate(f.createdAt, true)} · Updated {formatDate(f.updatedAt, true)}
        </p>
      </div>
    </div>
  );
}

function Meta({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-[11px] text-muted-foreground">{label}</dt>
      <dd className="truncate font-medium">{value}</dd>
    </div>
  );
}

function Comment({ title, text }: { title: string; text: string | null }) {
  return (
    <Panel title={title}>
      {text ? <p className="leading-relaxed whitespace-pre-wrap">{text}</p> : <p className="text-muted-foreground italic">No comment</p>}
    </Panel>
  );
}

function DetailSkeleton() {
  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <div className="space-y-6">
        <Skeleton className="h-20" />
        <Skeleton className="h-36" />
        <Skeleton className="h-96" />
      </div>
      <Skeleton className="h-80" />
    </div>
  );
}
