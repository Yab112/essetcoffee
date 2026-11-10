import Link from "next/link";
import { Suspense } from "react";
import { InvitePanel } from "@/components/admin/access-forms";
import { NoAccess, relTime, StatusBadge } from "@/components/admin/kit";
import { PageBody, PageHeader } from "@/components/admin/page-header";
import { STAFF_STATUS } from "@/lib/access/labels";
import { pickableRoles } from "@/lib/access/pick-roles";
import { can, requireStaff } from "@/lib/access/staff";
import { listRoles, listStaff } from "@/lib/data/access";
import { TableSkeleton } from "@/components/admin/skeletons";

export const metadata = { title: "Staff" };

export default function StaffPage() {
  return (
    <>
      <PageHeader title="Staff" am="ሰራተኞች" description="Everyone who can sign in to this admin, their roles, and whether they are active." />
      <Suspense fallback={<PageBody><TableSkeleton rows={4} cols={5} /></PageBody>}>
        <StaffList />
      </Suspense>
    </>
  );
}

async function StaffList() {
  const staff = await requireStaff();
  if (!can(staff, "staff.view")) return <PageBody><NoAccess permission="See staff" /></PageBody>;
  const [people, roles] = await Promise.all([listStaff(), can(staff, "roles.view") ? listRoles() : Promise.resolve([])]);
  return (
    <PageBody className="space-y-6">
      {can(staff, "staff.manage") && <InvitePanel roles={pickableRoles(staff, roles)} />}
      <div className="overflow-x-auto">
        <table className="admin-table min-w-[720px]">
          <thead>
            <tr>
              <th>Name</th>
              <th>Roles</th>
              <th>Status</th>
              <th>Last sign-in</th>
              <th>Added</th>
            </tr>
          </thead>
          <tbody>
            {people.map((p) => (
              <tr key={p.id}>
                <td>
                  <Link href={`/admin/access/staff/${p.id}`} className="font-medium text-primary hover:underline">
                    {p.name}
                  </Link>
                  {p.id === staff.id && <span className="ms-1.5 text-[11px] text-muted-foreground">(you)</span>}
                  <span className="block text-[11px] text-muted-foreground">{p.email}</span>
                </td>
                <td>{p.roles.map((r) => r.name).join(", ") || <span className="text-muted-foreground">No role</span>}</td>
                <td>
                  <StatusBadge tone={STAFF_STATUS[p.status].tone}>{STAFF_STATUS[p.status].label}</StatusBadge>
                </td>
                <td className="text-muted-foreground">{p.lastLoginAt ? relTime(p.lastLoginAt) : "Never"}</td>
                <td className="text-muted-foreground">{relTime(p.createdAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </PageBody>
  );
}
