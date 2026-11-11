import { Suspense } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { amFor } from "@/components/admin/content-bits";
import { FeedbackFiltersBar, type PlaceOptions } from "@/components/admin/feedback-filters";
import { FeedbackTable } from "@/components/admin/feedback-table";
import { PageBody, PageHeader } from "@/components/admin/page-header";
import { Button } from "@eset/ui/button";
import { Bone, TableSkeleton } from "@/components/admin/skeletons";
import { can, currentStaff } from "@/lib/access/staff";
import { listCategories, listFeedback, PAGE_SIZE, parseFilters } from "@/lib/data/feedback";
import { listLocations } from "@/lib/data/locations";
import { feedbackQuery, hasFeedbackFilters } from "@eset/core/filters";
import { PerPage } from "@/components/admin/per-page";

type SearchParams = PageProps<"/admin/feedback">["searchParams"];

/** Export needs "Manage guest feedback", so only people who hold it see the button. It downloads what the filters show. */
async function ExportButton({ searchParams }: { searchParams: SearchParams }) {
  const [staff, params] = await Promise.all([currentStaff(), searchParams]);
  if (!can(staff, "feedback.manage")) return null;
  const filters = parseFilters(params);
  const qs = feedbackQuery(filters);
  return (
    <Button variant="outline" size="sm" asChild className="hidden sm:inline-flex">
      {/* A file download from an API route, not a page. */}
      <a href={`/api/admin/export${qs ? `?${qs}` : ""}`}>{hasFeedbackFilters(filters) ? "Export filtered CSV" : "Export CSV"}</a>
    </Button>
  );
}

export default function FeedbackPage({ searchParams }: PageProps<"/admin/feedback">) {
  return (
    <>
      <PageHeader title="Responses" am={amFor("/admin/feedback")} description="Every questionnaire answer from café guests, with the branch, room and table they scanned.">
        <Suspense fallback={null}>
          <ExportButton searchParams={searchParams} />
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

async function FeedbackList({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const filters = parseFilters(params);
  const [{ rows, total, inTab, pages }, categories, locations] = await Promise.all([listFeedback(filters), listCategories(), listLocations()]);
  const cats = categories.map(({ id, name, color }) => ({ id, name, color }));
  const places: PlaceOptions = locations.map((b) => ({
    id: b.id,
    name: b.name,
    responses: b.responses,
    areas: b.areas.map((a) => ({ id: a.id, name: a.name, responses: a.responses, tables: a.tables.map((t) => ({ id: t.id, label: t.label, responses: t.responses })) })),
  }));

  const pageHref = (p: number) => {
    const qs = feedbackQuery({ ...filters, page: p }, { page: true });
    return `/admin/feedback${qs ? `?${qs}` : ""}`;
  };

  const per = filters.per ?? PAGE_SIZE;
  const from = total === 0 ? 0 : (filters.page - 1) * per + 1;
  const to = Math.min(filters.page * per, total);

  return (
    <>
      <FeedbackFiltersBar filters={filters} categories={cats} places={places} total={total} inTab={inTab} />
      <FeedbackTable key={JSON.stringify(filters)} rows={rows} categories={cats} />
      {total > 0 && (
        <div className="flex items-center justify-between gap-4 text-xs text-muted-foreground">
          <div className="flex items-center gap-4">
            <span className="tabular-nums">
              {from}–{to} of {total}
            </span>
            <PerPage value={per} fallback={PAGE_SIZE} path="/admin/feedback" query={feedbackQuery(filters)} />
          </div>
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
    <div className="space-y-4">
      <Bone className="h-8 w-full max-w-md" />
      <Bone className="h-8 w-full" />
      <TableSkeleton rows={10} cols={8} caption={false} />
    </div>
  );
}
