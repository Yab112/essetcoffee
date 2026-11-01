import { Suspense } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { amFor } from "@/components/admin/content-bits";
import { FeedbackFiltersBar } from "@/components/admin/feedback-filters";
import { FeedbackTable } from "@/components/admin/feedback-table";
import { PageBody, PageHeader } from "@/components/admin/page-header";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { can, currentStaff } from "@/lib/access/staff";
import { listCategories, listFeedback, PAGE_SIZE, parseFilters } from "@/lib/data/feedback";

/** Export needs "Manage guest feedback", so only people who hold it see the button. */
async function ExportButton() {
  if (!can(await currentStaff(), "feedback.manage")) return null;
  return (
    <Button variant="outline" size="sm" asChild className="hidden sm:inline-flex">
      {/* A file download from an API route, not a page. */}
      {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
      <a href="/api/admin/export">Export CSV</a>
    </Button>
  );
}

export default function FeedbackPage({ searchParams }: PageProps<"/admin/feedback">) {
  return (
    <>
      <PageHeader title="Responses" am={amFor("/admin/feedback")} description="Every questionnaire answer from café guests.">
        <Suspense fallback={null}>
          <ExportButton />
        </Suspense>
      </PageHeader>
      <PageBody className="space-y-4 pb-24">
        <Suspense fallback={<ListSkeleton />}>
          <FeedbackList searchParams={searchParams} />
        </Suspense>
      </PageBody>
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
        <div className="flex items-center justify-between gap-4 text-xs text-muted-foreground">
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
      <Skeleton className="h-9 w-full max-w-md" />
      <Skeleton className="h-8 w-full" />
      {Array.from({ length: 6 }).map((_, i) => (
        <Skeleton key={i} className="h-14 w-full" />
      ))}
    </div>
  );
}
