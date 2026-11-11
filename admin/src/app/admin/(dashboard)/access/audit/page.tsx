import Link from "next/link";
import { Suspense } from "react";
import { EmptyState, NoAccess, relTime } from "@/components/admin/kit";
import { PageBody, PageHeader } from "@/components/admin/page-header";
import { Input } from "@eset/ui/input";
import { can, requireStaff } from "@/lib/access/staff";
import { listAudit } from "@/lib/data/access";
import { TableSkeleton } from "@/components/admin/skeletons";
import { PerPage } from "@/components/admin/per-page";
import { AUDIT_PAGE_SIZE, parsePerPage } from "@eset/core/filters";

export const metadata = { title: "Audit log" };

const ACTION_LABELS: Record<string, string> = {
  "auth.login": "Signed in",
  "auth.logout": "Signed out",
  "auth.login_failed": "Sign-in failed",
  "auth.login_blocked": "Sign-in blocked (too many attempts)",
  "auth.password_reset": "Reset password",
  "auth.password_changed": "Changed password",
  "auth.reset_requested": "Asked for a reset link",
  "access.denied": "Refused: missing permission",
  "approval.requested": "Asked for approval",
  "approval.approved": "Approved",
  "approval.rejected": "Rejected",
  "approval.executed": "Change carried out",
  "approval.failed": "Approved change failed",
  "approval.cancelled": "Cancelled a request",
  "approval.waived": "Done without approval (nobody else could approve)",
  "staff.setup_owner": "Set up the first owner",
  "staff.invite_accepted": "Accepted invite",
  "staff.invite_resent": "Sent a new invite link",
  "staff.reset_link_sent": "Sent a reset link",
  "staff.sessions_revoked": "Signed someone out everywhere",
  "role.created": "Created a role",
  "menu.section_saved": "Saved a menu section",
  "menu.section_deleted": "Deleted a menu section",
  "menu.item_saved": "Saved a menu item",
  "menu.item_deleted": "Deleted a menu item",
  "menu.item_sold_out": "Marked a menu item sold out",
  "menu.item_back": "Marked a menu item available",
  "menu.item_hidden": "Hid a menu item",
  "menu.item_shown": "Showed a menu item",
  "feedback.exported": "Exported guest feedback",
  "location.branch_saved": "Saved a branch",
  "location.area_saved": "Saved a room",
  "location.table_saved": "Saved a table",
  "location.tables_added": "Added tables",
  "location.branch_deleted": "Deleted a branch",
  "location.area_deleted": "Deleted a room",
  "location.table_deleted": "Deleted a table",
  "location.branch_activated": "Switched a branch on",
  "location.branch_deactivated": "Switched a branch off",
  "location.area_activated": "Switched a room on",
  "location.area_deactivated": "Switched a room off",
  "location.table_activated": "Switched a table on",
  "location.table_deactivated": "Switched a table off",
  "location.reordered": "Reordered locations",
};

const WHAT = [
  ["", "Anything"],
  ["auth.", "Sign-ins and passwords"],
  ["approval.", "Approvals"],
  ["staff.", "Staff"],
  ["role.", "Roles"],
  ["menu.", "Café menu"],
  ["location.", "Feedback locations"],
  ["access.denied", "Refused actions"],
] as const;

export default function AuditPage({ searchParams }: PageProps<"/admin/access/audit">) {
  return (
    <>
      <PageHeader title="Audit log" am="መዝገብ" description="Every sign-in, refused action and change, with who did it, when and from where." />
      <Suspense fallback={<PageBody><TableSkeleton rows={12} cols={5} /></PageBody>}>
        <Audit searchParams={searchParams} />
      </Suspense>
    </>
  );
}

function device(ua: string | null) {
  if (!ua) return "";
  const b = /Edg\//.test(ua) ? "Edge" : /Chrome\//.test(ua) ? "Chrome" : /Firefox\//.test(ua) ? "Firefox" : /Safari\//.test(ua) ? "Safari" : "";
  const os = /Windows/.test(ua) ? "Windows" : /Mac OS/.test(ua) ? "macOS" : /Android/.test(ua) ? "Android" : /iPhone|iPad/.test(ua) ? "iOS" : /Linux/.test(ua) ? "Linux" : "";
  return [b, os].filter(Boolean).join(" on ");
}

async function Audit({ searchParams }: { searchParams: PageProps<"/admin/access/audit">["searchParams"] }) {
  const staff = await requireStaff();
  if (!can(staff, "audit.view")) return <PageBody><NoAccess permission="See the audit log" /></PageBody>;
  const sp = await searchParams;
  const one = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string).slice(0, 100) : undefined) || undefined;
  const per = parsePerPage(one("per"), AUDIT_PAGE_SIZE);
  const f = { who: one("who"), what: one("what"), target: one("target"), from: one("from"), to: one("to"), page: Math.max(1, Number(one("page")) || 1), per };
  const { rows, total, pages } = await listAudit(f);
  // The filters as a query, without the page (and without the default page size).
  const current = new URLSearchParams(
    Object.entries({ who: f.who, what: f.what, target: f.target, from: f.from, to: f.to, per: per === AUDIT_PAGE_SIZE ? undefined : String(per) }).filter(([, v]) => v) as [string, string][],
  );
  const qs = (page: number) => {
    const q = new URLSearchParams(current);
    if (page > 1) q.set("page", String(page));
    return `?${q}`;
  };

  return (
    <PageBody className="space-y-4">
      <form className="grid gap-2 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_9rem_9rem_auto]">
        <Input name="who" defaultValue={f.who} placeholder="Who (name)" aria-label="Who" />
        <select name="what" defaultValue={f.what ?? ""} className="native-select" aria-label="What">
          {WHAT.map(([v, l]) => (
            <option key={v} value={v}>{l}</option>
          ))}
        </select>
        <Input name="target" defaultValue={f.target} placeholder="Target contains" aria-label="Target" />
        <Input name="from" type="date" defaultValue={f.from} aria-label="From" />
        <Input name="to" type="date" defaultValue={f.to} aria-label="To" />
        <button className="h-8 border bg-card px-3 text-xs font-medium hover:bg-muted">Filter</button>
      </form>

      {rows.length === 0 ? (
        <EmptyState title="Nothing matches these filters" />
      ) : (
        <div className="overflow-x-auto">
          <table className="admin-table min-w-[900px]">
            <thead>
              <tr>
                <th>When</th>
                <th>Who</th>
                <th>Action</th>
                <th>Target</th>
                <th>Network</th>
                <th>Details</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const bad = r.action === "access.denied" || r.action.endsWith("failed") || r.action.endsWith("blocked");
                return (
                  <tr key={r.id}>
                    <td className="whitespace-nowrap text-muted-foreground" title={new Date(r.createdAt).toLocaleString("en-GB")}>{relTime(r.createdAt)}</td>
                    <td>{r.actorName ?? <span className="text-muted-foreground">—</span>}</td>
                    <td className={bad ? "font-medium text-destructive" : ""}>
                      {ACTION_LABELS[r.action] ?? r.action}
                      {typeof r.details?.title === "string" && <span className="block text-[11px] text-muted-foreground">{r.details.title}</span>}
                    </td>
                    <td className="font-mono text-[11px] break-all">{r.target ?? ""}</td>
                    <td className="text-[11px] text-muted-foreground">
                      <span className="font-mono">{r.ip ?? ""}</span>
                      <span className="block">{device(r.userAgent)}</span>
                    </td>
                    <td>
                      {Object.keys(r.details ?? {}).length > 0 && (
                        <details>
                          <summary className="cursor-pointer text-[11px] text-primary">Show</summary>
                          <pre className="mt-1 max-w-sm overflow-auto bg-muted p-2 font-mono text-[10px]">{JSON.stringify(r.details, null, 2)}</pre>
                        </details>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <span className="flex items-center gap-4">
          <span>{total.toLocaleString("en-US")} entries</span>
          <PerPage value={per} fallback={AUDIT_PAGE_SIZE} path="/admin/access/audit" query={current.toString()} />
        </span>
        <span className="flex gap-3">
          {f.page > 1 && <Link href={qs(f.page - 1)} className="text-primary">Previous</Link>}
          <span>Page {f.page} of {pages}</span>
          {f.page < pages && <Link href={qs(f.page + 1)} className="text-primary">Next</Link>}
        </span>
      </div>
    </PageBody>
  );
}
