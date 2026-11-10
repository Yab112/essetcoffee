import Link from "next/link";
import { Suspense } from "react";
import { ApprovalChange } from "@/components/admin/approval-change";
import { ApprovalDecide } from "@/components/admin/approval-decide";
import { EmptyState, inFuture, relTime, StatusBadge, type Tone } from "@/components/admin/kit";
import { PageBody, PageHeader } from "@/components/admin/page-header";
import { permissionDef } from "@eset/shared/access/permissions";
import { listApprovals, type ApprovalBox } from "@/lib/data/access";
import { APPROVAL_STATUSES, type ApprovalStatus } from "@eset/shared/types/staff";
import { cn } from "@/lib/utils";
import { CardsSkeleton } from "@/components/admin/skeletons";

export const metadata = { title: "Approvals" };

const STATUS: Record<ApprovalStatus, { label: string; tone: Tone }> = {
  pending: { label: "Waiting", tone: "warning" },
  approved: { label: "Approved", tone: "info" },
  executed: { label: "Approved · done", tone: "good" },
  rejected: { label: "Rejected", tone: "critical" },
  cancelled: { label: "Cancelled", tone: "neutral" },
  expired: { label: "Expired", tone: "neutral" },
  failed: { label: "Approved · failed", tone: "critical" },
};

const BOXES: { key: ApprovalBox; label: string }[] = [
  { key: "waiting", label: "Waiting for me" },
  { key: "mine", label: "My requests" },
  { key: "history", label: "History" },
];

export default function ApprovalsPage({ searchParams }: PageProps<"/admin/approvals">) {
  return (
    <>
      <PageHeader
        title="Approvals"
        am="ማጽደቂያ"
        description="Changes to the website, settings and staff access wait here until a second person approves them. Nobody can approve their own request."
      />
      <Suspense fallback={<PageBody><CardsSkeleton /></PageBody>}>
        <Approvals searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Approvals({ searchParams }: { searchParams: PageProps<"/admin/approvals">["searchParams"] }) {
  const sp = await searchParams;
  const box = (BOXES.some((b) => b.key === sp.box) ? sp.box : "waiting") as ApprovalBox;
  const status = APPROVAL_STATUSES.includes(sp.status as ApprovalStatus) ? (sp.status as ApprovalStatus) : undefined;
  const { rows, counts, me } = await listApprovals(box, status);

  return (
    <>
      <div className="mt-4 flex flex-wrap items-end gap-4 border-b px-4 lg:px-8">
        <nav className="-mb-px flex">
          {BOXES.map((b) => (
            <Link
              key={b.key}
              href={`/admin/approvals?box=${b.key}`}
              className={cn(
                "flex items-center gap-1.5 border-b-2 px-3 py-2 text-xs",
                box === b.key ? "border-primary font-semibold text-primary" : "border-transparent text-muted-foreground hover:text-foreground",
              )}
            >
              {b.label}
              <span className="tabular-nums text-muted-foreground">{counts[b.key]}</span>
            </Link>
          ))}
        </nav>
        {box !== "waiting" && (
          <form className="ms-auto flex items-center gap-2 pb-2 text-xs">
            <input type="hidden" name="box" value={box} />
            <label htmlFor="status" className="text-muted-foreground">Status</label>
            <select id="status" name="status" defaultValue={status ?? ""} className="native-select">
              <option value="">All</option>
              {APPROVAL_STATUSES.map((s) => (
                <option key={s} value={s}>{STATUS[s].label}</option>
              ))}
            </select>
            <button className="border bg-card px-2 py-1">Filter</button>
          </form>
        )}
      </div>

      <PageBody>
        {rows.length === 0 ? (
          <EmptyState title={box === "waiting" ? "Nothing is waiting for you" : "No requests here"}>
            {box === "waiting" ? "When a colleague asks for a change you can approve, it appears here." : "Requests you or others make show up in these tabs."}
          </EmptyState>
        ) : (
          <ul className="space-y-4">
            {rows.map((a) => (
              <li key={a.id} id={a.id} className="scroll-mt-28 border bg-card">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b px-4 py-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold">{a.title}</p>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                      Asked by {a.requestedById === me ? "you" : a.requestedByName} · {relTime(a.createdAt)}
                      {a.status === "pending" && <> · expires {inFuture(a.expiresAt)}</>}
                      {" "}· approver needs “{permissionDef(a.approverPermission)?.label ?? a.approverPermission}”
                    </p>
                  </div>
                  <StatusBadge tone={STATUS[a.status].tone}>{STATUS[a.status].label}</StatusBadge>
                </div>
                <div className="space-y-4 p-4">
                  {a.summary && <p className="text-xs">{a.summary}</p>}
                  <div className="overflow-x-auto bg-muted/40 p-3">
                    <ApprovalChange action={a.action} payload={a.payload} before={a.before} />
                  </div>
                  {a.status === "pending" ? (
                    <ApprovalDecide id={a.id} canDecide={!a.cannotDecide} why={a.cannotDecide} isMine={a.requestedById === me} />
                  ) : (
                    <p className="text-[11px] text-muted-foreground">
                      {a.decidedByName ? `${a.status === "cancelled" ? "Cancelled" : "Decided"} by ${a.decidedById === me ? "you" : a.decidedByName}` : "Closed"}
                      {a.decidedAt && ` · ${relTime(a.decidedAt)}`}
                      {a.decisionNote && <> · “{a.decisionNote}”</>}
                      {a.error && <span className="text-destructive"> · {a.error}</span>}
                    </p>
                  )}
                  {a.status === "executed" && typeof a.result?.link === "string" && (
                    <p className="text-[11px] break-all">
                      Invite link (email isn’t set up): <code className="bg-muted px-1">{a.result.link}</code>
                    </p>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </PageBody>
    </>
  );
}
