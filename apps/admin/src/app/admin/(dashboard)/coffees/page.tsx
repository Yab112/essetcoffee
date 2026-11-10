import Link from "next/link";
import { Suspense } from "react";
import { CoffeeRowActions } from "@/components/admin/coffee-row-actions";
import { amFor, EmptyCard, TableCaption, Thumb, WaitingBadge, WaitingNewNotice } from "@/components/admin/content-bits";
import { PageBody, PageHeader } from "@/components/admin/page-header";
import { Button } from "@/components/ui/button";
import { adminListCoffees } from "@/lib/data/admin-content";
import { waitingForList } from "@/lib/data/waiting";
import { COFFEE_STATUSES } from "@eset/shared/types/content";
import en from "@eset/shared/i18n/dictionaries/en";
import { cn } from "@/lib/utils";
import { TableSkeleton } from "@/components/admin/skeletons";
import { siteUrl } from "@/lib/site-url";

export const metadata = { title: "Coffees" };

export default function CoffeesAdminPage() {
  return (
    <>
      <PageHeader
        title="Coffees"
        am={amFor("/admin/coffees")}
        description="The lots on your public offer list. Changes go live once a second person approves them."
      >
        <Button asChild size="sm">
          <Link href="/admin/coffees/new">New coffee</Link>
        </Button>
      </PageHeader>
      <PageBody>
        <Suspense fallback={<TableSkeleton rows={9} cols={6} thumb />}>
          <CoffeeTable />
        </Suspense>
      </PageBody>
    </>
  );
}

async function CoffeeTable() {
  const [rows, waiting] = await Promise.all([adminListCoffees(), waitingForList("coffee")]);
  const notice = <WaitingNewNotice count={waiting.created} what={["coffee", "coffees"]} />;
  if (rows.length === 0)
    return (
      <>
        {notice}
        <EmptyCard title="No coffees yet" body="Add your first lot and it will appear on the offer list." href="/admin/coffees/new" cta="New coffee" />
      </>
    );

  const live = rows.filter((r) => r.published).length;
  return (
    <>
      {notice}
      <TableCaption>
        <span>
          {rows.length} coffees · {live} published
          {waiting.byId.size > 0 && ` · ${waiting.byId.size} with a change waiting`}
        </span>
        <a href={siteUrl("/en/coffees")} target="_blank" rel="noreferrer" className="hover:text-foreground hover:underline">
          View offer list ↗
        </a>
      </TableCaption>
      <div className="overflow-x-auto">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Coffee</th>
              <th>Region</th>
              <th>Process · Grade</th>
              <th>Availability</th>
              <th>Languages</th>
              <th className="text-end">Live</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((c) => {
              const langs = (["ar", "zh", "am"] as const).filter((l) => c.name[l]);
              return (
                <tr key={c.id}>
                  <td>
                    <Link href={`/admin/coffees/${c.id}`} className="group flex items-center gap-3">
                      <Thumb src={c.images[0]} />
                      <span className="min-w-0">
                        <span className="block truncate font-medium text-primary group-hover:underline">{c.name.en}</span>
                        <span className="block font-mono text-[11px] text-muted-foreground">{c.lotCode}</span>
                      </span>
                    </Link>
                    {waiting.byId.has(c.id) && (
                      <span className="mt-1 block ps-12">
                        <WaitingBadge kind={waiting.byId.get(c.id)} />
                      </span>
                    )}
                  </td>
                  <td className="text-muted-foreground">{c.origin?.name.en ?? "—"}</td>
                  <td className="text-muted-foreground">
                    {en.process[c.process]} · {c.grade}
                    {c.featured && <span className="ms-2 border px-1 py-px text-[10px] font-semibold text-foreground">Featured</span>}
                  </td>
                  <td>
                    <CoffeeRowActions id={c.id} status={c.status} published={c.published} part="status" options={STATUS_OPTIONS} />
                  </td>
                  <td>
                    <span className="flex gap-1">
                      <LangTag on>EN</LangTag>
                      {(["ar", "zh", "am"] as const).map((l) => (
                        <LangTag key={l} on={langs.includes(l)}>
                          {l.toUpperCase()}
                        </LangTag>
                      ))}
                    </span>
                  </td>
                  <td className="text-end">
                    <CoffeeRowActions id={c.id} status={c.status} published={c.published} part="published" />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}

const STATUS_OPTIONS = COFFEE_STATUSES.map((s) => ({ value: s, label: en.status[s] }));

function LangTag({ on, children }: { on: boolean; children: React.ReactNode }) {
  return (
    <span
      title={on ? "Translated" : "Falls back to English"}
      className={cn("border px-1 py-px text-[10px] font-semibold", on ? "text-foreground" : "border-dashed text-muted-foreground/60")}
    >
      {children}
    </span>
  );
}
