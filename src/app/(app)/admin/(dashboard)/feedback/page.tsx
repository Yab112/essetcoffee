import { Suspense } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Download } from "lucide-react";
import { FeedbackFiltersBar } from "@/components/admin/feedback-filters";
import { FeedbackTable } from "@/components/admin/feedback-table";
import { PageHeader } from "@/components/admin/page-header";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { listCategories, listFeedback, PAGE_SIZE, parseFilters } from "@/lib/data/feedback";

export default function FeedbackPage({ searchParams }: PageProps<"/admin/feedback">) {
  return (
    <>
      <PageHeader title="Responses" description="Every questionnaire answer from café guests.">
        <Button variant="outline" size="sm" asChild className="hidden sm:inline-flex">
          <a href="/api/admin/export">
            <Download /> Export CSV
          </a>
        </Button>
      </PageHeader>
      <div className="mx-auto w-full max-w-7xl flex-1 space-y-4 px-4 py-6 pb-24 sm:px-6 lg:px-8">
        <Suspense fallback={<ListSkeleton />}>
          <FeedbackList searchParams={searchParams} />
        </Suspense>
      </div>
    </>
  );
}

async function FeedbackList({ searchParams }: { searchParams: PageProps<"/admin/feedback">["searchParams"] }) {
  const params = await searchParams;
  const filters = parseFilters(params);
  const [{ rows, total, pages }, categories] = await Promise.all([listFeedback(filters), listCategories()]);
  const cats = categories.map(({ id, name, color }) => ({ id, name, color }));

  const pageHref = (p: number) => {
    const qs = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) if (typeof v === "string" && k !== "page") qs.set(k, v);
    if (p > 1) qs.set("page", String(p));
    const s = qs.toString();
    return `/admin/feedback${s ? `?${s}` : ""}`;
  };

  const from = total === 0 ? 0 : (filters.page - 1) * PAGE_SIZE + 1;
  const to = Math.min(filters.page * PAGE_SIZE, total);

  return (
    <>
      <FeedbackFiltersBar filters={filters} categories={cats} />
      <FeedbackTable key={JSON.stringify(filters)} rows={rows} categories={cats} />
      {total > 0 && (
        <div className="flex items-center justify-between gap-4 text-sm text-muted-foreground">
          <span className="tabular-nums">
            {from}–{to} of {total}
          </span>
          <div className="flex items-center gap-1">
            <Button variant="outline" size="icon-sm" asChild={filters.page > 1} disabled={filters.page <= 1}>
              {filters.page > 1 ? (
                <Link href={pageHref(filters.page - 1)} aria-label="Previous page">
                  <ChevronLeft />
                </Link>
              ) : (
                <ChevronLeft />
              )}
            </Button>
            <span className="px-2 tabular-nums">
              {filters.page} / {pages}
            </span>
            <Button variant="outline" size="icon-sm" asChild={filters.page < pages} disabled={filters.page >= pages}>
              {filters.page < pages ? (
                <Link href={pageHref(filters.page + 1)} aria-label="Next page">
                  <ChevronRight />
                </Link>
              ) : (
                <ChevronRight />
              )}
            </Button>
          </div>
        </div>
      )}
    </>
  );
}

function ListSkeleton() {
  return (
    <div className="space-y-3">
      <Skeleton className="h-10 w-full max-w-md rounded-xl" />
      <Skeleton className="h-9 w-full rounded-lg" />
      {Array.from({ length: 6 }).map((_, i) => (
        <Skeleton key={i} className="h-16 w-full rounded-lg" />
      ))}
    </div>
  );
}
