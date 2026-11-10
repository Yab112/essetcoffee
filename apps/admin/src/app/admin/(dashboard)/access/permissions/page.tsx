import Link from "next/link";
import { Suspense } from "react";
import { NoAccess, StatusBadge } from "@/components/admin/kit";
import { PageBody, PageHeader } from "@/components/admin/page-header";
import { RISK_TONE } from "@/lib/access/labels";
import { AREAS, PERMISSIONS } from "@eset/shared/access/permissions";
import { can, requireStaff } from "@/lib/access/staff";
import { listRoles } from "@/lib/data/access";
import { TableSkeleton } from "@/components/admin/skeletons";

export const metadata = { title: "Permissions" };

export default function PermissionsPage() {
  return (
    <>
      <PageHeader title="Permissions" am="ፈቃዶች" description="Every permission in the admin, how risky it is, and which roles include it. Permissions are fixed; roles are built from them." />
      <Suspense fallback={<PageBody><TableSkeleton rows={12} cols={7} caption={false} /></PageBody>}>
        <Matrix />
      </Suspense>
    </>
  );
}

async function Matrix() {
  const staff = await requireStaff();
  if (!can(staff, "roles.view")) return <PageBody><NoAccess permission="See roles" /></PageBody>;
  const roles = await listRoles();
  return (
    <PageBody>
      <div className="overflow-x-auto">
        <table className="admin-table min-w-[900px]">
          <thead>
            <tr>
              <th className="w-[34%]">Permission</th>
              <th>Risk</th>
              {roles.map((r) => (
                <th key={r.id} className="text-center">
                  <Link href={`/admin/access/roles/${r.id}`} className="hover:text-foreground">{r.name}</Link>
                </th>
              ))}
            </tr>
          </thead>
          {AREAS.map((a) => (
            <tbody key={a.key}>
              <tr>
                <td colSpan={2 + roles.length} className="bg-muted/50 py-1.5 text-[11px] font-semibold">
                  {a.label} <span className="font-normal text-muted-foreground">· {a.am}</span>
                </td>
              </tr>
              {PERMISSIONS.filter((p) => p.area === a.key).map((p) => (
                <tr key={p.key}>
                  <td>
                    <span className="font-medium">{p.label}</span>
                    <span className="block text-[11px] text-muted-foreground">{p.description}</span>
                    <span className="block font-mono text-[10px] text-muted-foreground">{p.key}</span>
                  </td>
                  <td>
                    <StatusBadge tone={RISK_TONE[p.risk]}>{p.risk}</StatusBadge>
                  </td>
                  {roles.map((r) => (
                    <td key={r.id} className="text-center">
                      {r.permissions.includes(p.key) ? (
                        <span className="font-semibold text-primary" aria-label="Included">✓</span>
                      ) : (
                        <span className="text-border" aria-label="Not included">·</span>
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          ))}
        </table>
      </div>
    </PageBody>
  );
}
