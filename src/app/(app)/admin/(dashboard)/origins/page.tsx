import Link from "next/link";
import { Suspense } from "react";
import { Plus } from "lucide-react";
import { EmptyCard, PublishedDot, Thumb } from "@/components/admin/content-bits";
import { PageBody, PageHeader } from "@/components/admin/page-header";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { adminListOrigins } from "@/lib/data/admin-content";
import en from "@/lib/i18n/dictionaries/en";

export const metadata = { title: "Origins" };

export default function OriginsAdminPage() {
  return (
    <>
      <PageHeader title="Origins" description="The growing regions shown on the website. Coffees are linked to a region.">
        <Button asChild>
          <Link href="/admin/origins/new">
            <Plus /> New origin
          </Link>
        </Button>
      </PageHeader>
      <PageBody>
        <Suspense fallback={<Skeleton className="h-96 w-full" />}>
          <OriginTable />
        </Suspense>
      </PageBody>
    </>
  );
}

async function OriginTable() {
  const rows = await adminListOrigins();
  if (rows.length === 0)
    return <EmptyCard title="No origins yet" body="Add a growing region to link coffees to it." href="/admin/origins/new" cta="New origin" />;
  return (
    <div className="overflow-hidden rounded-lg border bg-card">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-muted/40 text-xs text-muted-foreground">
            <tr>
              <th className="px-4 py-2.5 text-start font-medium">Origin</th>
              <th className="px-4 py-2.5 text-start font-medium">Altitude</th>
              <th className="px-4 py-2.5 text-start font-medium">Harvest</th>
              <th className="px-4 py-2.5 text-start font-medium">Coffees</th>
              <th className="px-4 py-2.5 text-start font-medium">Status</th>
              <th className="px-4 py-2.5 text-end font-medium">Order</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {rows.map((o) => (
              <tr key={o.id} className="hover:bg-muted/30">
                <td className="px-4 py-3">
                  <Link href={`/admin/origins/${o.id}`} className="flex items-center gap-3">
                    <Thumb src={o.image} />
                    <span className="min-w-0">
                      <span className="block truncate font-medium hover:underline">{o.name.en ?? o.slug}</span>
                      <span className="block font-mono text-[11px] text-muted-foreground">/{o.slug}</span>
                    </span>
                  </Link>
                </td>
                <td className="px-4 py-3 text-muted-foreground tabular-nums">
                  {o.altitudeMin || o.altitudeMax ? `${o.altitudeMin ?? "?"}–${o.altitudeMax ?? "?"} m` : "—"}
                </td>
                <td className="px-4 py-3 text-muted-foreground">
                  {o.harvestMonths.length ? o.harvestMonths.map((m) => en.months[m - 1]).join(", ") : "—"}
                </td>
                <td className="px-4 py-3 tabular-nums">{o.coffeeCount}</td>
                <td className="px-4 py-3">
                  <PublishedDot on={o.published} />
                </td>
                <td className="px-4 py-3 text-end text-muted-foreground tabular-nums">{o.sortOrder}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
