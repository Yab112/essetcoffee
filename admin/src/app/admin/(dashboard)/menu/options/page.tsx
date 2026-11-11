import { Suspense } from "react";
import { amFor } from "@/components/admin/content-bits";
import { OptionGroupsManager } from "@/components/admin/menu-options-manager";
import { PageBody, PageHeader } from "@/components/admin/page-header";
import { TableSkeleton } from "@/components/admin/skeletons";
import { can, requireStaff } from "@/lib/access/staff";
import { listOptionGroups } from "@/lib/data/menu";

export const metadata = { title: "Option groups" };

export default function OptionGroupsPage() {
  return (
    <>
      <PageHeader
        title="Option groups"
        am={amFor("/admin/menu/options")}
        crumbs={[{ label: "Café menu", href: "/admin/menu" }]}
        description="Choices that several items share, such as milk or an extra shot, with their price. Attach them to items in the item editor."
      />
      <PageBody>
        <Suspense fallback={<TableSkeleton rows={4} cols={4} />}>
          <Groups />
        </Suspense>
      </PageBody>
    </>
  );
}

async function Groups() {
  const staff = await requireStaff("menu.view");
  const groups = await listOptionGroups();
  return <OptionGroupsManager groups={groups} canManage={can(staff, "menu.manage")} />;
}
