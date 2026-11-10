import { Suspense } from "react";
import { AuthForm } from "@/components/admin/auth-form";
import { Panel } from "@/components/admin/kit";
import { PageBody, PageHeader } from "@/components/admin/page-header";
import { AREAS, permissionDef } from "@eset/shared/access/permissions";
import { PASSWORD_RULE, requireStaff } from "@/lib/access/staff";
import { changePassword } from "@/server/auth-actions";
import { FormSkeleton } from "@/components/admin/skeletons";

export const metadata = { title: "Your account" };

export default function AccountPage() {
  return (
    <>
      <PageHeader title="Your account" am="የእርስዎ መለያ" description="Your details, what you can do in the admin, and your password." />
      <Suspense fallback={<PageBody><FormSkeleton sections={2} /></PageBody>}>
        <Account />
      </Suspense>
    </>
  );
}

async function Account() {
  const staff = await requireStaff();
  return (
    <PageBody className="grid gap-6 lg:grid-cols-2">
      <div className="space-y-6">
        <Panel title="Details">
          <dl className="grid grid-cols-[7rem_1fr] gap-y-2 text-xs">
            <dt className="text-muted-foreground">Name</dt>
            <dd>{staff.name}</dd>
            <dt className="text-muted-foreground">Email</dt>
            <dd>{staff.email}</dd>
            <dt className="text-muted-foreground">Roles</dt>
            <dd>{staff.roleNames.join(", ") || "None"}</dd>
          </dl>
          <p className="mt-3 text-[11px] text-muted-foreground">To change your name, email or roles, ask an owner. Nobody can change their own access.</p>
        </Panel>
        <Panel title="Change password" description={PASSWORD_RULE}>
          <AuthForm
            action={changePassword}
            submit="Change password"
            autoFocus={false}
            fields={[
              { name: "current", label: "Current password", type: "password", autoComplete: "current-password" },
              { name: "password", label: "New password", type: "password", autoComplete: "new-password" },
              { name: "confirm", label: "New password again", type: "password", autoComplete: "new-password" },
            ]}
          />
        </Panel>
      </div>
      <Panel title="What you can do" description="Everything your roles add up to.">
        <div className="space-y-3">
          {AREAS.map((a) => {
            const keys = staff.permissions.filter((p) => permissionDef(p)?.area === a.key);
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
      </Panel>
    </PageBody>
  );
}
