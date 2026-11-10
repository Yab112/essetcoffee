import Link from "next/link";
import { Suspense } from "react";
import { QrCode } from "lucide-react";
import { amFor } from "@/components/admin/content-bits";
import { Stat, StatStrip } from "@/components/admin/kit";
import { LocationManager } from "@/components/admin/location-manager";
import { PageBody, PageHeader } from "@/components/admin/page-header";
import { TableSkeleton } from "@/components/admin/skeletons";
import { Button } from "@/components/ui/button";
import { can, requireStaff } from "@/lib/access/staff";
import { listLocations } from "@/lib/data/locations";

export const metadata = { title: "Feedback locations" };

export default function LocationsPage() {
  return (
    <>
      <PageHeader
        title="Locations"
        am={amFor("/admin/feedback/locations")}
        description="Branches, their rooms or areas, and the tables in each. Every table has its own QR code: guests who scan it are tagged with the table, room and branch."
      >
        <Button variant="outline" size="sm" asChild>
          <Link href="/admin/feedback/locations/qr">
            <QrCode /> Print all QR codes
          </Link>
        </Button>
      </PageHeader>
      <PageBody>
        <Suspense fallback={<TableSkeleton rows={8} cols={5} />}>
          <Locations />
        </Suspense>
      </PageBody>
    </>
  );
}

async function Locations() {
  const staff = await requireStaff("feedback.view");
  const branches = await listLocations();
  const areas = branches.flatMap((b) => b.areas);
  const tables = areas.flatMap((a) => a.tables);
  const live = tables.filter((t) => t.active && branches.some((b) => b.active && b.areas.some((a) => a.active && a.id === t.areaId))).length;
  const tagged = branches.reduce((n, b) => n + b.responses, 0);
  return (
    <div className="space-y-8">
      <StatStrip>
        <Stat label="Branches" value={branches.length} />
        <Stat label="Rooms and areas" value={areas.length} />
        <Stat label="Tables" value={tables.length} hint={`${live} tagging responses`} attention={live < tables.length} />
        <Stat label="Responses with a table" value={tagged} />
      </StatStrip>
      <LocationManager branches={branches} canManage={can(staff, "feedback.manage")} />
    </div>
  );
}
