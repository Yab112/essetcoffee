import Link from "next/link";
import { Suspense } from "react";
import { amFor, EmptyCard, PublishedDot, TableCaption, Thumb, WaitingBadge, WaitingNewNotice } from "@/components/admin/content-bits";
import { PageBody, PageHeader } from "@/components/admin/page-header";
import { Button } from "@/components/ui/button";
import { adminListTeam } from "@/lib/data/admin-content";
import { waitingForList } from "@/lib/data/waiting";
import { TableSkeleton } from "@/components/admin/skeletons";

export const metadata = { title: "Team" };

export default function TeamAdminPage() {
  return (
    <>
      <PageHeader title="Team" am={amFor("/admin/team")} description="The people shown on the About page.">
        <Button asChild size="sm">
          <Link href="/admin/team/new">New member</Link>
        </Button>
      </PageHeader>
      <PageBody>
        <Suspense fallback={<TableSkeleton rows={4} cols={5} thumb />}>
          <TeamTable />
        </Suspense>
      </PageBody>
    </>
  );
}

async function TeamTable() {
  const [rows, waiting] = await Promise.all([adminListTeam(), waitingForList("team")]);
  const notice = <WaitingNewNotice count={waiting.created} what={["team member", "team members"]} />;
  if (rows.length === 0)
    return (
      <>
        {notice}
        <EmptyCard title="No team members yet" body="Add the people buyers will work with." href="/admin/team/new" cta="New member" />
      </>
    );
  return (
    <>
      {notice}
      <TableCaption>
        <span>
          {rows.length} {rows.length === 1 ? "person" : "people"} · {rows.filter((r) => r.published).length} published
        </span>
      </TableCaption>
      <div className="overflow-x-auto">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Role</th>
              <th>Markets</th>
              <th>Email</th>
              <th className="text-end">Status</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((m) => (
              <tr key={m.id}>
                <td>
                  <Link href={`/admin/team/${m.id}`} className="group flex items-center gap-3">
                    <Thumb src={m.photo} />
                    <span className="font-medium text-primary group-hover:underline">{m.name}</span>
                  </Link>
                </td>
                <td className="text-muted-foreground">{m.role.en ?? "—"}</td>
                <td className="text-muted-foreground">{m.markets ?? "—"}</td>
                <td className="text-muted-foreground">{m.email ?? "—"}</td>
                <td className="text-end">
                  <span className="inline-flex flex-wrap justify-end gap-1">
                    <WaitingBadge kind={waiting.byId.get(m.id)} />
                    <PublishedDot on={m.published} />
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
