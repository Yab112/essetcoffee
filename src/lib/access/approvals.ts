import "server-only";
import { connection } from "next/server";
import { LessThan } from "typeorm";
import { approvalRepo, getDb, roleRepo, staffRepo } from "@/lib/db";
import type { ApprovalRequest } from "@/lib/db/staff-entities";
import { permissionDef } from "./permissions";
import { AccessError, audit, can, rolePermissions, type Staff } from "./staff";

// Second-person approval ("maker-checker"). A change to the public website, to
// settings, or to who has access is stored as a request with everything needed
// to carry it out. A different staff member, holding both `approvals.decide`
// and the action's approver permission, approves it, and the stored change is
// then applied automatically. Nobody can approve their own request, or a
// request that would raise their own access.

const DAY = 24 * 3600 * 1000;

export type ApprovalRule = { approver: string; ttl: number; /** May run at once when nobody else could approve. */ waivable?: boolean };

export const APPROVAL_RULES: Record<string, ApprovalRule> = {
  "content.save": { approver: "content.publish", ttl: 7 * DAY },
  "content.patch": { approver: "content.publish", ttl: 7 * DAY },
  "content.delete": { approver: "content.publish", ttl: 7 * DAY },
  "settings.save": { approver: "settings.edit", ttl: 7 * DAY },
  // Page text, photo slots and the logo.
  "site.save": { approver: "content.publish", ttl: 7 * DAY },
  // Inviting is waivable so the first owner can bring in colleagues; it is
  // still recorded as "approval.waived" in the audit log.
  "staff.invite": { approver: "staff.manage", ttl: 3 * DAY, waivable: true },
  "staff.set_roles": { approver: "staff.manage", ttl: 3 * DAY },
  "staff.disable": { approver: "staff.manage", ttl: 3 * DAY },
  "staff.enable": { approver: "staff.manage", ttl: 3 * DAY },
  "role.update": { approver: "roles.manage", ttl: 3 * DAY },
  "role.delete": { approver: "roles.manage", ttl: 3 * DAY },
  // Sending a campaign to the list. Waivable so a one-person team can still
  // send; the waiver is recorded in the audit log.
  "email.send": { approver: "email.send", ttl: 3 * DAY, waivable: true },
};

export type ChangeRequest = {
  action: keyof typeof APPROVAL_RULES;
  target: string;
  title: string;
  summary: string;
  payload: Record<string, unknown>;
  before?: Record<string, unknown> | null;
  /** Staff whose access this change would raise: they cannot approve it. */
  beneficiaries?: string[];
};

export type Outcome =
  | { kind: "pending"; approval: ApprovalRequest; replaced?: boolean }
  | { kind: "waived"; result: Record<string, unknown> };

/** Marks pending requests past their expiry as expired. Cheap; called on reads. */
export async function expireStale() {
  // Uses the current time, so it must run per request, never while prerendering.
  await connection();
  await (await approvalRepo()).update({ status: "pending", expiresAt: LessThan(new Date()) }, { status: "expired" });
}

/** Staff (other than `exclude`) who could decide a request needing `approver`. */
async function eligibleApprovers(approver: string, exclude: string[]) {
  // Two queries in total (people, roles), not one roles query per person.
  const [users, roles] = await Promise.all([(await staffRepo()).findBy({ status: "active" }), (await roleRepo()).find()]);
  const perms = new Map(roles.map((r) => [r.id, rolePermissions(r)]));
  return users.filter((u) => {
    if (exclude.includes(u.id)) return false;
    const held = new Set(u.roleIds.flatMap((id) => perms.get(id) ?? []));
    return held.has("approvals.decide") && held.has(approver);
  });
}

/**
 * Asks for a change. Returns the pending request, or (for waivable actions
 * when no one else could approve) carries it out at once.
 */
export async function requestChange(staff: Staff, req: ChangeRequest): Promise<Outcome> {
  const rule = APPROVAL_RULES[req.action];
  await expireStale();
  const repo = await approvalRepo();

  // One waiting change per item: your own is replaced, someone else's blocks.
  const waiting = await repo.findOneBy({ target: req.target, status: "pending" });
  let replaced = false;
  if (waiting) {
    if (waiting.requestedById !== staff.id)
      throw new AccessError(`${waiting.requestedByName} already has a change to this waiting for approval. It needs a decision first.`);
    await repo.update(waiting.id, { status: "cancelled", decisionNote: "Replaced by a newer version", decidedAt: new Date() });
    replaced = true;
  }

  const exclude = [staff.id, ...(req.beneficiaries ?? [])];
  if (rule.waivable && (await eligibleApprovers(rule.approver, exclude)).length === 0) {
    const { execute } = await import("./executors");
    const result = await execute(req.action, req.payload, staff);
    await audit(staff, "approval.waived", req.target, { action: req.action, title: req.title, reason: "No one else could approve" });
    return { kind: "waived", result };
  }

  const approval = await repo.save({
    action: req.action,
    title: req.title.slice(0, 200),
    summary: req.summary,
    target: req.target,
    payload: { ...req.payload, __beneficiaries: req.beneficiaries ?? [] },
    before: req.before ?? null,
    approverPermission: rule.approver,
    status: "pending",
    requestedById: staff.id,
    requestedByName: staff.name,
    expiresAt: new Date(Date.now() + rule.ttl),
  } as Partial<ApprovalRequest> as ApprovalRequest);
  await audit(staff, "approval.requested", req.target, { approvalId: approval.id, action: req.action, title: req.title });
  return { kind: "pending", approval, replaced };
}

/** Why this staff member cannot decide this request, or null if they can. */
export function cannotDecide(staff: Staff, a: Pick<ApprovalRequest, "requestedById" | "approverPermission" | "payload" | "status">) {
  if (a.status !== "pending") return "This request has already been decided.";
  if (a.requestedById === staff.id) return "You asked for this change, so someone else has to approve it.";
  if (((a.payload.__beneficiaries as string[]) ?? []).includes(staff.id)) return "This change would raise your own access, so someone else has to approve it.";
  if (!can(staff, "approvals.decide")) return "You don’t have the “Decide approvals” permission.";
  if (!can(staff, a.approverPermission))
    return `Approving this needs the “${permissionDef(a.approverPermission)?.label ?? a.approverPermission}” permission.`;
  return null;
}

export async function decide(staff: Staff, id: string, approve: boolean, note: string | null) {
  await expireStale();
  const repo = await approvalRepo();
  const a = await repo.findOneBy({ id });
  if (!a) throw new AccessError("That request no longer exists.");
  const why = cannotDecide(staff, a);
  if (why) throw new AccessError(why);
  if (!approve && !note?.trim()) throw new AccessError("Add a short note saying why it is rejected.");

  // Claim it atomically, so two approvers clicking at once cannot both run it.
  const claimed = await (await getDb())
    .createQueryBuilder()
    .update("ApprovalRequest")
    .set({ status: approve ? "approved" : "rejected", decidedById: staff.id, decidedByName: staff.name, decisionNote: note, decidedAt: new Date() })
    .where("id = :id AND status = 'pending'", { id })
    .returning("id")
    .execute();
  if (!claimed.affected) throw new AccessError("Someone else decided this request a moment ago.");

  if (!approve) {
    await audit(staff, "approval.rejected", a.target, { approvalId: id, action: a.action, note });
    return { status: "rejected" as const };
  }

  await audit(staff, "approval.approved", a.target, { approvalId: id, action: a.action });
  try {
    const { execute } = await import("./executors");
    const { __beneficiaries, ...payload } = a.payload;
    void __beneficiaries;
    const result = await execute(a.action, payload, staff);
    await repo.update(id, { status: "executed", result: result as never, executedAt: new Date() });
    await audit(staff, "approval.executed", a.target, { approvalId: id, action: a.action });
    return { status: "executed" as const };
  } catch (err) {
    const message = err instanceof Error ? err.message : "The change could not be applied.";
    await repo.update(id, { status: "failed", error: message, executedAt: new Date() });
    await audit(staff, "approval.failed", a.target, { approvalId: id, action: a.action, error: message });
    return { status: "failed" as const, error: message };
  }
}

export async function cancel(staff: Staff, id: string) {
  const repo = await approvalRepo();
  const a = await repo.findOneBy({ id });
  if (!a || a.status !== "pending") throw new AccessError("Only a waiting request can be cancelled.");
  if (a.requestedById !== staff.id) throw new AccessError("Only the person who asked can cancel a request.");
  await repo.update(id, { status: "cancelled", decidedAt: new Date(), decidedById: staff.id, decidedByName: staff.name });
  await audit(staff, "approval.cancelled", a.target, { approvalId: id, action: a.action });
}

/** Pending requests by target, for "change waiting" badges in lists and editors. */
export async function pendingByTarget(prefix: string) {
  await expireStale();
  const rows = await (await approvalRepo())
    .createQueryBuilder("a")
    .where("a.status = 'pending' AND a.target LIKE :p", { p: `${prefix}%` })
    .getMany();
  return new Map(rows.map((r) => [r.target, r]));
}

/** How many requests this staff member could decide right now (for the nav badge). */
export async function waitingForMe(staff: Staff) {
  if (!can(staff, "approvals.decide")) return 0;
  await expireStale();
  const rows = await (await approvalRepo()).findBy({ status: "pending" });
  return rows.filter((a) => !cannotDecide(staff, a)).length;
}

/** How many of this person's own requests still wait for someone else to decide. */
export async function myPendingCount(staff: Staff) {
  return (await approvalRepo()).countBy({ status: "pending", requestedById: staff.id });
}
