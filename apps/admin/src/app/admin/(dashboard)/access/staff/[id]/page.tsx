import { notFound } from "next/navigation";
import { Suspense } from "react";
import { StaffActions, StaffRolesForm } from "@/components/admin/access-forms";
import { NoAccess, Panel, relTime, StatusBadge } from "@/components/admin/kit";
import { PageBody, PageHeader } from "@/components/admin/page-header";
import { AREAS, permissionDef } from "@eset/shared/access/permissions";
import { STAFF_STATUS } from "@/lib/access/labels";
import { pickableRoles } from "@/lib/access/pick-roles";
import { can, requireStaff } from "@/lib/access/staff";
import { getStaffMember, listRoles } from "@/lib/data/access";
import { CardsSkeleton, HeaderSkeleton } from "@/components/admin/skeletons";

export const metadata = { title: "Staff member" };

export default function StaffMemberPage({ params }: PageProps<"/admin/access/staff/[id]">) {
  return (
    <Suspense fallback={<><HeaderSkeleton back /><PageBody><CardsSkeleton count={3} /></PageBody></>}>
      <Member params={params} />
    </Suspense>
  );
}

function browser(ua: string | null) {
  if (!ua) return "Unknown device";
  const b = /Edg\//.test(ua) ? "Edge" : /Chrome\//.test(ua) ? "Chrome" : /Firefox\//.test(ua) ? "Firefox" : /Safari\//.test(ua) ? "Safari" : "Browser";
  const os = /Windows/.test(ua) ? "Windows" : /Mac OS/.test(ua) ? "macOS" : /Android/.test(ua) ? "Android" : /iPhone|iPad/.test(ua) ? "iOS" : /Linux/.test(ua) ? "Linux" : "";
  return `${b}${os ? ` on ${os}` : ""}`;
}

async function Member({ params }: { params: PageProps<"/admin/access/staff/[id]">["params"] }) {
  const { id } = await params;
  const staff = await requireStaff();
  if (!can(staff, "staff.view")) return <PageBody><NoAccess permission="See staff" /></PageBody>;
  const [m, roles] = await Promise.all([getStaffMember(id), can(staff, "roles.view") ? listRoles() : Promise.resolve([])]);
  if (!m) notFound();
  const self = m.id === staff.id;
  const manage = can(staff, "staff.manage");

  return (
    <>
      <PageHeader title={m.name} description={m.email} crumbs={[{ label: "Staff", href: "/admin/access/staff" }]}>
        <StatusBadge tone={STAFF_STATUS[m.status].tone}>{STAFF_STATUS[m.status].label}</StatusBadge>
      </PageHeader>
      <PageBody className="space-y-6">
        <p className="text-[11px] text-muted-foreground">
          Added {relTime(m.createdAt)} · last sign-in {m.lastLoginAt ? relTime(m.lastLoginAt) : "never"}
          {m.status === "invited" && " · hasn’t accepted the invite yet"}
        </p>

        {manage && (
          <Panel title="Actions">
            <StaffActions userId={m.id} status={m.status} self={self} />
          </Panel>
        )}

        <div className="grid gap-6 lg:grid-cols-2">
          <Panel title="Roles" description="What this person can do. Changes need a second person’s approval.">
            {manage ? (
              <StaffRolesForm
                userId={m.id}
                roles={pickableRoles(staff, roles)}
                current={m.roles.map((r) => r.id)}
                disabled={self ? "You can’t change your own roles." : undefined}
              />
            ) : (
              <p className="text-xs">{m.roles.map((r) => r.name).join(", ") || "No role"}</p>
            )}
          </Panel>

          <Panel title="Permissions" description="Everything their roles add up to.">
            {m.permissions.length === 0 ? (
              <p className="text-xs text-muted-foreground">None. They can sign in but see nothing.</p>
            ) : (
              <div className="space-y-3">
                {AREAS.map((a) => {
                  const keys = m.permissions.filter((p) => permissionDef(p)?.area === a.key);
                  if (!keys.length) return null;
                  return (
                    <div key={a.key}>
                      <p className="text-[11px] font-semibold text-muted-foreground">{a.label}</p>
                      <ul className="mt-1 space-y-0.5 text-xs">
                        {keys.map((k) => (
                          <li key={k}>{permissionDef(k)?.label}</li>
                        ))}
                      </ul>
                    </div>
                  );
                })}
              </div>
            )}
          </Panel>
        </div>

        <Panel title="Signed in on" description="Sessions last 12 hours.">
          {m.sessions.length === 0 ? (
            <p className="text-xs text-muted-foreground">Not signed in anywhere right now.</p>
          ) : (
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Device</th>
                  <th>Network</th>
                  <th>Since</th>
                </tr>
              </thead>
              <tbody>
                {m.sessions.map((s) => (
                  <tr key={s.id}>
                    <td>{browser(s.userAgent)}</td>
                    <td className="font-mono text-[11px]">{s.ip ?? "—"}</td>
                    <td className="text-muted-foreground">{relTime(s.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Panel>
      </PageBody>
    </>
  );
}
