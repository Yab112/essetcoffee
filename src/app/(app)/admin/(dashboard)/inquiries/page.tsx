import Link from "next/link";
import { Suspense } from "react";
import { ChevronLeft, ChevronRight, Inbox, Star } from "lucide-react";
import { timeAgo } from "@/components/admin/badges";
import { InquiryFilters } from "@/components/admin/inquiry-filters";
import { InquiryStatusBadge, KindBadge, LotChips } from "@/components/admin/inquiry-bits";
import { PageBody, PageHeader } from "@/components/admin/page-header";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { adminListInquiries, parseInquiryFilters } from "@/lib/data/admin-content";
import type { Inquiry } from "@/lib/db/content-entities";
import { cn } from "@/lib/utils";

export const metadata = { title: "Inquiries" };

type SP = Record<string, string | string[] | undefined>;

export default function InquiriesPage({ searchParams }: PageProps<"/admin/inquiries">) {
  return (
    <>
      <Suspense fallback={<PageHeader title="Inquiries" description="Sample, quote and contact requests from the website." />}>
        <Header />
      </Suspense>
      <PageBody className="space-y-5">
        <Suspense fallback={<Skeleton className="h-20 w-full" />}>
          <InquiryFilters />
        </Suspense>
        <Suspense fallback={<Skeleton className="h-96 w-full" />}>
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
      <div className="flex flex-col items-center rounded-lg border border-dashed bg-card px-6 py-16 text-center">
        <span className="flex size-10 items-center justify-center rounded-full bg-muted text-muted-foreground">
          <Inbox className="size-5" />
        </span>
        <p className="mt-4 font-semibold">No inquiries here</p>
        <p className="mt-1 max-w-sm text-sm text-muted-foreground">
          {filters.q || filters.kind || filters.starred
            ? "Nothing matches these filters. Try clearing the search or chips."
            : "When buyers request samples or a price offer on the website, they appear here."}
        </p>
      </div>
    );
  }

  const pageHref = (p: number) => {
    const q = new URLSearchParams();
    for (const [k, v] of Object.entries(sp)) {
      const one = Array.isArray(v) ? v[0] : v;
      if (one && k !== "page") q.set(k, one);
    }
    if (p > 1) q.set("page", String(p));
    const s = q.toString();
    return s ? `/admin/inquiries?${s}` : "/admin/inquiries";
  };

  return (
    <div className="overflow-hidden rounded-lg border bg-card">
      <div className="flex items-center justify-between border-b px-4 py-3 text-xs text-muted-foreground">
        <span>
          {total} {total === 1 ? "inquiry" : "inquiries"}
        </span>
        {pages > 1 && (
          <span>
            Page {filters.page} of {pages}
          </span>
        )}
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-muted/40 text-xs text-muted-foreground">
            <tr>
              <th className="px-4 py-2.5 text-start font-medium">Type</th>
              <th className="px-4 py-2.5 text-start font-medium">Buyer</th>
              <th className="px-4 py-2.5 text-start font-medium">Country → port</th>
              <th className="px-4 py-2.5 text-start font-medium">Lots</th>
              <th className="px-4 py-2.5 text-start font-medium">Volume</th>
              <th className="px-4 py-2.5 text-start font-medium">Status</th>
              <th className="px-4 py-2.5 text-end font-medium">Received</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {rows.map((i) => (
              <Row key={i.id} i={i} />
            ))}
          </tbody>
        </table>
      </div>
      {pages > 1 && (
        <div className="flex items-center justify-end gap-2 border-t px-4 py-3">
          <Button variant="outline" size="sm" asChild={filters.page > 1} disabled={filters.page <= 1}>
            {filters.page > 1 ? (
              <Link href={pageHref(filters.page - 1)}>
                <ChevronLeft /> Previous
              </Link>
            ) : (
              <span>
                <ChevronLeft /> Previous
              </span>
            )}
          </Button>
          <Button variant="outline" size="sm" asChild={filters.page < pages} disabled={filters.page >= pages}>
            {filters.page < pages ? (
              <Link href={pageHref(filters.page + 1)}>
                Next <ChevronRight />
              </Link>
            ) : (
              <span>
                Next <ChevronRight />
              </span>
            )}
          </Button>
        </div>
      )}
    </div>
  );
}

function Row({ i }: { i: Inquiry }) {
  const href = `/admin/inquiries/${i.id}`;
  const isNew = i.status === "new";
  return (
    <tr className={cn("relative hover:bg-muted/30", isNew && "bg-primary/[0.03]")}>
      <td className="px-4 py-3 align-top">
        <KindBadge kind={i.kind} />
      </td>
      <td className="max-w-64 px-4 py-3 align-top">
        <Link href={href} className="block after:absolute after:inset-0">
          <span className={cn("flex items-center gap-1.5 truncate", isNew ? "font-semibold" : "font-medium")}>
            {i.starred && <Star className="size-3.5 shrink-0 fill-amber-400 text-amber-400" aria-label="Starred" />}
            <span className="truncate">{i.name}</span>
            {i.company && <span className="truncate font-normal text-muted-foreground">· {i.company}</span>}
          </span>
          <span className="block truncate text-xs text-muted-foreground">{i.email}</span>
        </Link>
      </td>
      <td className="px-4 py-3 align-top text-muted-foreground">
        {i.country || i.destination ? (
          <span className="whitespace-nowrap">
            {i.country ?? "—"}
            {i.destination && <> → {i.destination}</>}
          </span>
        ) : (
          "—"
        )}
      </td>
      <td className="px-4 py-3 align-top">
        <LotChips lots={i.lots} />
      </td>
      <td className="px-4 py-3 align-top whitespace-nowrap text-muted-foreground">{i.volume ?? "—"}</td>
      <td className="px-4 py-3 align-top">
        <InquiryStatusBadge status={i.status} />
      </td>
      <td className="px-4 py-3 text-end align-top text-xs whitespace-nowrap text-muted-foreground" title={new Date(i.createdAt).toLocaleString("en-GB")}>
        {timeAgo(new Date(i.createdAt))}
      </td>
    </tr>
  );
}
