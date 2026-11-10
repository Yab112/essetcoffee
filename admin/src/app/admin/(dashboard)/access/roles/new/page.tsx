import { Suspense } from "react";
import { NoAccess } from "@/components/admin/kit";
import { PageBody, PageHeader } from "@/components/admin/page-header";
import { RoleEditor } from "@/components/admin/role-editor";
import { can, requireStaff } from "@/lib/access/staff";
import { getRole } from "@/lib/data/access";
import { CardsSkeleton } from "@/components/admin/skeletons";

export const metadata = { title: "New role" };

export default function NewRolePage({ searchParams }: PageProps<"/admin/access/roles/new">) {
  return (
    <>
      <PageHeader title="New role" am="አዲስ ሚና" crumbs={[{ label: "Roles", href: "/admin/access/roles" }]} description="Creating a role needs no approval: it grants nothing until someone is given it." />
      <Suspense fallback={<PageBody><CardsSkeleton count={4} /></PageBody>}>
        <NewRole searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function NewRole({ searchParams }: { searchParams: PageProps<"/admin/access/roles/new">["searchParams"] }) {
  const staff = await requireStaff();
  if (!can(staff, "roles.manage")) return <PageBody><NoAccess permission="Manage roles" /></PageBody>;
  const from = (await searchParams).from;
  const src = typeof from === "string" ? await getRole(from) : null;
  return (
    <PageBody>
      <RoleEditor
        name={src ? `${src.name} (copy)` : ""}
        description={src?.description ?? ""}
        permissions={(src?.permissions ?? []).filter((p) => staff.permissions.includes(p))}
        builtin={false}
        holders={[]}
        mine={staff.permissions}
        canManage
        holdsIt={false}
      />
    </PageBody>
  );
}
