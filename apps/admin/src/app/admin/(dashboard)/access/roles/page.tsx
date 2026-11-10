import Link from "next/link";
import { Suspense } from "react";
import { NoAccess, StatusBadge } from "@/components/admin/kit";
import { PageBody, PageHeader } from "@/components/admin/page-header";
import { Button } from "@/components/ui/button";
import { PERMISSION_KEYS } from "@eset/shared/access/permissions";
import { can, requireStaff } from "@/lib/access/staff";
import { listRoles } from "@/lib/data/access";
import { HeaderSkeleton, TableSkeleton } from "@/components/admin/skeletons";

export const metadata = { title: "Roles" };

export default function RolesPage() {
  return (
    <Suspense fallback={<><HeaderSkeleton action /><PageBody><TableSkeleton rows={6} cols={4} caption={false} /></PageBody></>}>
      <Roles />
    </Suspense>
  );
}

async function Roles() {
  const staff = await requireStaff();
  const header = (
    <PageHeader title="Roles" am="ሚናዎች" description="A role is a named bundle of permissions. A person’s access is everything their roles add up to.">
      {can(staff, "roles.manage") && (
        <Button size="sm" asChild>
          <Link href="/admin/access/roles/new">New role</Link>
        </Button>
      )}
    </PageHeader>
  );
  if (!can(staff, "roles.view")) return <>{header}<PageBody><NoAccess permission="See roles" /></PageBody></>;
  const roles = await listRoles();
  return (
    <>
      {header}
      <PageBody>
        <div className="overflow-x-auto">
          <table className="admin-table min-w-[720px]">
            <thead>
              <tr>
                <th>Role</th>
                <th>Permissions</th>
                <th>Held by</th>
                <th>Type</th>
              </tr>
            </thead>
            <tbody>
              {roles.map((r) => (
                <tr key={r.id}>
                  <td className="max-w-md">
                    <Link href={`/admin/access/roles/${r.id}`} className="font-medium text-primary hover:underline">{r.name}</Link>
                    <span className="block text-[11px] text-muted-foreground">{r.description}</span>
                  </td>
                  <td className="tabular-nums">
                    {r.permissions.length} <span className="text-muted-foreground">of {PERMISSION_KEYS.length}</span>
                  </td>
                  <td>{r.holders.length ? r.holders.map((h) => h.name).join(", ") : <span className="text-muted-foreground">Nobody</span>}</td>
                  <td>{r.builtin ? <StatusBadge tone="neutral">Built-in</StatusBadge> : <StatusBadge tone="info">Custom</StatusBadge>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </PageBody>
    </>
  );
}
