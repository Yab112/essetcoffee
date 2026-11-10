import Link from "next/link";
import { Suspense } from "react";
import { amFor } from "@/components/admin/content-bits";
import { Stat, StatStrip } from "@/components/admin/kit";
import { MenuManager } from "@/components/admin/menu-manager";
import { PageBody, PageHeader } from "@/components/admin/page-header";
import { TableSkeleton } from "@/components/admin/skeletons";
import { Button } from "@/components/ui/button";
import { can, requireStaff } from "@/lib/access/staff";
import { getMenu, serializeMenu } from "@/lib/data/menu";
import { uploadsEnabled } from "@/server/content-actions";
import { siteUrl } from "@/lib/site-url";

export const metadata = { title: "Café menu" };

export default function MenuPage() {
  return (
    <>
      <PageHeader title="Café menu" am={amFor("/admin/menu")} description="What guests see when they scan the table QR code. Changes show on the menu at once.">
        <Button variant="outline" size="sm" asChild>
          <Link href={siteUrl("/menu")} target="_blank">
            View guest menu ↗
          </Link>
        </Button>
        <Button variant="outline" size="sm" asChild>
          <Link href="/admin/menu/qr">QR code</Link>
        </Button>
      </PageHeader>
      <PageBody>
        <Suspense fallback={<TableSkeleton rows={10} cols={5} />}>
          <Menu />
        </Suspense>
      </PageBody>
    </>
  );
}

async function Menu() {
  const staff = await requireStaff("menu.view");
  const [menu, uploads] = await Promise.all([getMenu(), uploadsEnabled()]);
  const items = menu.flatMap((s) => s.items);
  const soldOut = items.filter((i) => !i.available).length;
  const hidden = items.filter((i) => !i.visible).length;
  return (
    <div className="space-y-8">
      <StatStrip>
        <Stat label="Sections" value={menu.length} />
        <Stat label="Items" value={items.length} hint={`${items.length - hidden} on the guest menu`} />
        <Stat label="Sold out" value={soldOut} attention={soldOut > 0} hint={soldOut ? "Marked unavailable for guests" : "Everything available"} />
        <Stat label="Hidden" value={hidden} hint="Not shown to guests" />
      </StatStrip>
      <MenuManager menu={serializeMenu(menu)} canManage={can(staff, "menu.manage")} uploads={uploads} />
    </div>
  );
}
