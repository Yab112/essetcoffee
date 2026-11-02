import { notFound } from "next/navigation";
import { Suspense } from "react";
import { NoAccess } from "@/components/admin/kit";
import { PageBody, PageHeader } from "@/components/admin/page-header";
import { RoleEditor } from "@/components/admin/role-editor";
import { can, requireStaff } from "@/lib/access/staff";
import { getRole } from "@/lib/data/access";
import { staffRepo } from "@/lib/db";
import { CardsSkeleton, HeaderSkeleton } from "@/components/admin/skeletons";

export const metadata = { title: "Role" };

export default function RolePage({ params }: PageProps<"/admin/access/roles/[id]">) {
  return (
    <Suspense fallback={<><HeaderSkeleton back /><PageBody><CardsSkeleton count={4} /></PageBody></>}>
      <Role params={params} />
    </Suspense>
  );
}

async function Role({ params }: { params: PageProps<"/admin/access/roles/[id]">["params"] }) {
  const { id } = await params;
  const staff = await requireStaff();
  if (!can(staff, "roles.view")) return <PageBody><NoAccess permission="See roles" /></PageBody>;
  const role = await getRole(id);
  if (!role) notFound();
  const me = await (await staffRepo()).findOneBy({ id: staff.id });
  return (
    <>
      <PageHeader title={role.name} description={role.builtin ? "Built-in role" : "Custom role"} crumbs={[{ label: "Roles", href: "/admin/access/roles" }]} />
      <PageBody>
        <RoleEditor
          id={role.id}
          name={role.name}
          description={role.description}
          permissions={role.permissions}
          builtin={role.builtin}
          holders={role.holders}
          mine={staff.permissions}
          canManage={can(staff, "roles.manage")}
          holdsIt={!!me?.roleIds.includes(role.id)}
        />
      </PageBody>
    </>
  );
}
