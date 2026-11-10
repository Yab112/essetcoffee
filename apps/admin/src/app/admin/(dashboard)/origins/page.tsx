import Link from "next/link";
import { Suspense } from "react";
import { amFor, EmptyCard, PublishedDot, TableCaption, Thumb, WaitingBadge, WaitingNewNotice } from "@/components/admin/content-bits";
import { PageBody, PageHeader } from "@/components/admin/page-header";
import { Button } from "@/components/ui/button";
import { adminListOrigins } from "@/lib/data/admin-content";
import { waitingForList } from "@/lib/data/waiting";
import en from "@eset/shared/i18n/dictionaries/en";
import { TableSkeleton } from "@/components/admin/skeletons";

export const metadata = { title: "Origins" };

export default function OriginsAdminPage() {
  return (
    <>
      <PageHeader
        title="Origins"
        am={amFor("/admin/origins")}
        description="The growing regions shown on the website. Coffees are linked to a region."
      >
        <Button asChild size="sm">
          <Link href="/admin/origins/new">New origin</Link>
        </Button>
      </PageHeader>
      <PageBody>
        <Suspense fallback={<TableSkeleton rows={7} cols={6} thumb />}>
          <OriginTable />
        </Suspense>
      </PageBody>
    </>
  );
}

async function OriginTable() {
  const [rows, waiting] = await Promise.all([adminListOrigins(), waitingForList("origin")]);
  const notice = <WaitingNewNotice count={waiting.created} what={["origin", "origins"]} />;
  if (rows.length === 0)
    return (
      <>
        {notice}
        <EmptyCard title="No origins yet" body="Add a growing region to link coffees to it." href="/admin/origins/new" cta="New origin" />
      </>
    );
  return (
    <>
      {notice}
      <TableCaption>
        <span>
          {rows.length} {rows.length === 1 ? "origin" : "origins"} · {rows.filter((r) => r.published).length} published
        </span>
      </TableCaption>
      <div className="overflow-x-auto">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Origin</th>
              <th>Altitude</th>
              <th>Harvest</th>
              <th>Coffees</th>
              <th>Status</th>
              <th className="text-end">Order</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((o) => (
              <tr key={o.id}>
                <td>
                  <Link href={`/admin/origins/${o.id}`} className="group flex items-center gap-3">
                    <Thumb src={o.image} />
                    <span className="min-w-0">
                      <span className="block truncate font-medium text-primary group-hover:underline">{o.name.en ?? o.slug}</span>
                      <span className="block font-mono text-[11px] text-muted-foreground">/{o.slug}</span>
                    </span>
                  </Link>
                </td>
                <td className="text-muted-foreground tabular-nums">
                  {o.altitudeMin || o.altitudeMax ? `${o.altitudeMin ?? "?"}–${o.altitudeMax ?? "?"} m` : "—"}
                </td>
                <td className="text-muted-foreground">{o.harvestMonths.length ? o.harvestMonths.map((m) => en.months[m - 1]).join(", ") : "—"}</td>
                <td className="tabular-nums">{o.coffeeCount}</td>
                <td>
                  <span className="flex flex-wrap gap-1">
                    <PublishedDot on={o.published} />
                    <WaitingBadge kind={waiting.byId.get(o.id)} />
                  </span>
                </td>
                <td className="text-end text-muted-foreground tabular-nums">{o.sortOrder}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
