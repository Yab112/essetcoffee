import Link from "next/link";
import { Suspense } from "react";
import { amFor, TableCaption } from "@/components/admin/content-bits";
import { InquiryFilters } from "@/components/admin/inquiry-filters";
import { InquiryStatusBadge, KindBadge, LotChips } from "@/components/admin/inquiry-bits";
import { EmptyState, relTime } from "@/components/admin/kit";
import { PageBody, PageHeader } from "@/components/admin/page-header";
import { Button } from "@eset/ui/button";
import { adminListInquiries, parseInquiryFilters } from "@/lib/data/admin-content";
import type { Inquiry } from "@eset/core/types/content";
import { inquirySummary } from "@eset/core/inquiry/summary";
import { cn } from "@eset/ui/utils";
import { Bone, TableSkeleton } from "@/components/admin/skeletons";
import { PerPage } from "@/components/admin/per-page";
import { INQUIRY_PAGE_SIZE } from "@eset/core/filters";

export const metadata = { title: "Inquiries" };

type SP = Record<string, string | string[] | undefined>;

export default function InquiriesPage({ searchParams }: PageProps<"/admin/inquiries">) {
  return (
    <>
      <Suspense fallback={<PageHeader title="Inquiries" am={amFor("/admin/inquiries")} description="Sample, quote and contact requests from the website." />}>
        <Header />
      </Suspense>
      <PageBody className="space-y-5">
        <Suspense fallback={<div className="space-y-3"><Bone className="h-8 w-full max-w-xl" /><Bone className="h-7 w-80 max-w-full" /></div>}>
          <InquiryFilters />
        </Suspense>
        <Suspense fallback={<TableSkeleton rows={10} cols={6} />}>
          <InquiryTable searchParams={searchParams as Promise<SP>} />
        </Suspense>
      </PageBody>
    </>
  );
}

async function Header() {
  const { total } = await adminListInquiries({ status: "new", page: 1 });
  return (
    <PageHeader
      title="Inquiries"
      am={amFor("/admin/inquiries")}
      description={
        total > 0
          ? `${total} new ${total === 1 ? "request" : "requests"} waiting for a reply.`
          : "Sample, quote and contact requests from the website. You’re all caught up."
      }
    />
  );
}

async function InquiryTable({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const parsed = parseInquiryFilters(sp);
  // No status in the URL means the default "Open" view; "all" means every non-archived request.
  const rawStatus = Array.isArray(sp.status) ? sp.status[0] : sp.status;
  const filters = { ...parsed, status: rawStatus ? parsed.status : ("open" as const) };
  const { rows, total, pages } = await adminListInquiries(filters);

  if (rows.length === 0) {
    return (
      <EmptyState title="No inquiries here">
        {filters.q || filters.kind || filters.starred
          ? "Nothing matches these filters. Try clearing the search or chips."
          : "When buyers request samples or a price offer on the website, they appear here."}
      </EmptyState>
    );
  }

  const current = new URLSearchParams();
  for (const [k, v] of Object.entries(sp)) {
    const one = Array.isArray(v) ? v[0] : v;
    if (one && k !== "page") current.set(k, one);
  }
  const pageHref = (p: number) => {
    const q = new URLSearchParams(current);
    if (p > 1) q.set("page", String(p));
    const s = q.toString();
    return s ? `/admin/inquiries?${s}` : "/admin/inquiries";
  };

  return (
    <>
      <TableCaption>
        <span>
          {total} {total === 1 ? "inquiry" : "inquiries"}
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
              <th className="hidden sm:table-cell">Type</th>
              <th>Buyer</th>
              <th className="hidden md:table-cell">Request</th>
              <th className="hidden lg:table-cell">Lots</th>
              <th>Status</th>
              <th className="hidden text-end sm:table-cell">Received</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((i) => (
              <Row key={i.id} i={i} />
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex items-center justify-between gap-2 border-t pt-3">
        <PerPage value={filters.per ?? INQUIRY_PAGE_SIZE} fallback={INQUIRY_PAGE_SIZE} path="/admin/inquiries" query={current.toString()} />
        {pages > 1 && (
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" asChild={filters.page > 1} disabled={filters.page <= 1}>
              {filters.page > 1 ? <Link href={pageHref(filters.page - 1)}>‹ Previous</Link> : <span>‹ Previous</span>}
            </Button>
            <Button variant="outline" size="sm" asChild={filters.page < pages} disabled={filters.page >= pages}>
              {filters.page < pages ? <Link href={pageHref(filters.page + 1)}>Next ›</Link> : <span>Next ›</span>}
            </Button>
          </div>
        )}
      </div>
    </>
  );
}

function Row({ i }: { i: Inquiry }) {
  const href = `/admin/inquiries/${i.id}`;
  const isNew = i.status === "new";
  const summary = inquirySummary(i);
  return (
    <tr className="relative">
      <td className="hidden sm:table-cell">
        <KindBadge kind={i.kind} />
      </td>
      <td className="max-w-64">
        <Link href={href} className="group block after:absolute after:inset-0">
          <span className={cn("flex items-center gap-1.5 truncate text-primary group-hover:underline", isNew ? "font-semibold" : "font-medium")}>
            {i.starred && (
              <span className="text-amber-500" aria-label="Starred" title="Starred">
                ★
              </span>
            )}
            <span className="truncate">{i.name}</span>
            {i.company && <span className="truncate font-normal text-muted-foreground">· {i.company}</span>}
          </span>
          <span className="block truncate text-[11px] text-muted-foreground">
            <span className="sm:hidden">{relTime(i.createdAt)} · </span>
            {i.email}
          </span>
        </Link>
      </td>
      <td className="hidden max-w-80 text-muted-foreground md:table-cell">
        <span className="block truncate" title={summary}>
          {summary}
        </span>
      </td>
      <td className="hidden lg:table-cell">
        <LotChips lots={i.lots} />
      </td>
      <td>
        <InquiryStatusBadge status={i.status} />
      </td>
      <td className="hidden text-end whitespace-nowrap text-muted-foreground sm:table-cell" title={new Date(i.createdAt).toLocaleString("en-GB")}>
        {relTime(i.createdAt)}
      </td>
    </tr>
  );
}
