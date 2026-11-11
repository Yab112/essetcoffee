import { Suspense } from "react";
import { amFor } from "@/components/admin/content-bits";
import { MenuSettingsForm } from "@/components/admin/menu-settings-form";
import { PageBody, PageHeader } from "@/components/admin/page-header";
import { FormSkeleton } from "@/components/admin/skeletons";
import { can, requireStaff } from "@/lib/access/staff";
import { getMenuSettings } from "@/lib/data/menu";

export const metadata = { title: "Menu settings" };

export default function MenuSettingsPage() {
  return (
    <>
      <PageHeader
        title="Menu settings"
        am={amFor("/admin/menu/settings")}
        crumbs={[{ label: "Café menu", href: "/admin/menu" }]}
        description="The note under the guest menu, and when sold-out items come back each day."
      />
      <PageBody>
        <Suspense fallback={<FormSkeleton sections={2} fields={2} />}>
          <Settings />
        </Suspense>
      </PageBody>
    </>
  );
}

async function Settings() {
  const staff = await requireStaff("menu.view");
  const settings = await getMenuSettings();
  return <MenuSettingsForm settings={settings} canManage={can(staff, "menu.manage")} />;
}
