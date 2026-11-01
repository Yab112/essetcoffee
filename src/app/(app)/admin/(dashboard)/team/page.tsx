import Link from "next/link";
import { Suspense } from "react";
import { Plus } from "lucide-react";
import { EmptyCard, PublishedDot, Thumb } from "@/components/admin/content-bits";
import { PageBody, PageHeader } from "@/components/admin/page-header";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { adminListTeam } from "@/lib/data/admin-content";

export const metadata = { title: "Team" };

export default function TeamAdminPage() {
  return (
    <>
      <PageHeader title="Team" description="The people shown on the About page.">
        <Button asChild>
          <Link href="/admin/team/new">
            <Plus /> New member
          </Link>
        </Button>
      </PageHeader>
      <PageBody>
        <Suspense fallback={<Skeleton className="h-96 w-full" />}>
          <TeamTable />
        </Suspense>
      </PageBody>
    </>
  );
}

async function TeamTable() {
  const rows = await adminListTeam();
  if (rows.length === 0) return <EmptyCard title="No team members yet" body="Add the people buyers will work with." href="/admin/team/new" cta="New member" />;
  return (
    <div className="overflow-hidden rounded-lg border bg-card">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-muted/40 text-xs text-muted-foreground">
            <tr>
              <th className="px-4 py-2.5 text-start font-medium">Name</th>
              <th className="px-4 py-2.5 text-start font-medium">Role</th>
              <th className="px-4 py-2.5 text-start font-medium">Markets</th>
              <th className="px-4 py-2.5 text-start font-medium">Email</th>
              <th className="px-4 py-2.5 text-end font-medium">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {rows.map((m) => (
              <tr key={m.id} className="hover:bg-muted/30">
                <td className="px-4 py-3">
                  <Link href={`/admin/team/${m.id}`} className="flex items-center gap-3">
                    <Thumb src={m.photo} className="size-10 rounded-full" />
                    <span className="font-medium hover:underline">{m.name}</span>
                  </Link>
                </td>
                <td className="px-4 py-3 text-muted-foreground">{m.role.en ?? "—"}</td>
                <td className="px-4 py-3 text-muted-foreground">{m.markets ?? "—"}</td>
                <td className="px-4 py-3 text-muted-foreground">{m.email ?? "—"}</td>
                <td className="px-4 py-3 text-end">
                  <PublishedDot on={m.published} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
