import Link from "next/link";
import { Suspense } from "react";
import { Plus } from "lucide-react";
import { CoffeeRowActions } from "@/components/admin/coffee-row-actions";
import { EmptyCard, Thumb } from "@/components/admin/content-bits";
import { PageBody, PageHeader } from "@/components/admin/page-header";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { adminListCoffees } from "@/lib/data/admin-content";
import en from "@/lib/i18n/dictionaries/en";

export const metadata = { title: "Coffees" };

export default function CoffeesAdminPage() {
  return (
    <>
      <PageHeader title="Coffees" description="The lots on your public offer list. Changes go live as soon as you save.">
        <Button asChild>
          <Link href="/admin/coffees/new">
            <Plus /> New coffee
          </Link>
        </Button>
      </PageHeader>
      <PageBody>
        <Suspense fallback={<Skeleton className="h-96 w-full" />}>
          <CoffeeTable />
        </Suspense>
      </PageBody>
    </>
  );
}

async function CoffeeTable() {
  const rows = await adminListCoffees();
  if (rows.length === 0)
    return <EmptyCard title="No coffees yet" body="Add your first lot and it will appear on the offer list." href="/admin/coffees/new" cta="New coffee" />;

  const live = rows.filter((r) => r.published).length;
  return (
    <div className="overflow-hidden rounded-lg border bg-card">
      <div className="flex items-center justify-between border-b px-4 py-3 text-xs text-muted-foreground">
        <span>
          {rows.length} coffees · {live} published
        </span>
        <a href="/en/coffees" target="_blank" rel="noreferrer" className="hover:text-foreground">
          View offer list ↗
        </a>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-muted/40 text-xs text-muted-foreground">
            <tr className="text-start">
              <th className="px-4 py-2.5 text-start font-medium">Coffee</th>
              <th className="px-4 py-2.5 text-start font-medium">Region</th>
              <th className="px-4 py-2.5 text-start font-medium">Process · Grade</th>
              <th className="px-4 py-2.5 text-start font-medium">Availability</th>
              <th className="px-4 py-2.5 text-start font-medium">Languages</th>
              <th className="px-4 py-2.5 text-end font-medium">Live</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {rows.map((c) => {
              const langs = (["ar", "zh", "am"] as const).filter((l) => c.name[l]);
              return (
                <tr key={c.id} className="hover:bg-muted/30">
                  <td className="px-4 py-3">
                    <Link href={`/admin/coffees/${c.id}`} className="flex items-center gap-3">
                      <Thumb src={c.images[0]} />
                      <span className="min-w-0">
                        <span className="block truncate font-medium hover:underline">{c.name.en}</span>
                        <span className="block font-mono text-[11px] text-muted-foreground">{c.lotCode}</span>
                      </span>
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">{c.origin?.name.en ?? "—"}</td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {en.process[c.process]} · {c.grade}
                    {c.featured && <span className="ms-2 rounded bg-secondary px-1.5 py-0.5 text-[10px] font-semibold text-secondary-foreground">Featured</span>}
                  </td>
                  <td className="px-4 py-3" colSpan={1}>
                    <CoffeeRowActions id={c.id} status={c.status} published={c.published} part="status" />
                  </td>
                  <td className="px-4 py-3">
                    <span className="flex gap-1">
                      <LangTag on>EN</LangTag>
                      {(["ar", "zh", "am"] as const).map((l) => (
                        <LangTag key={l} on={langs.includes(l)}>
                          {l.toUpperCase()}
                        </LangTag>
                      ))}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-end">
                    <CoffeeRowActions id={c.id} status={c.status} published={c.published} part="published" />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function LangTag({ on, children }: { on: boolean; children: React.ReactNode }) {
  return (
    <span
      title={on ? "Translated" : "Falls back to English"}
      className={`rounded px-1 py-0.5 text-[10px] font-semibold ${on ? "bg-secondary text-secondary-foreground" : "bg-muted text-muted-foreground/50"}`}
    >
      {children}
    </span>
  );
}
