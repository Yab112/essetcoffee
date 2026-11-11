import { Brackets } from "typeorm";
import { cannotDecide, expireStale } from "@api/lib/access/approvals";
import { builtinRole } from "@eset/core/access/permissions";
import { ensureBuiltinRoles, permissionsFor, requireStaff, rolePermissions } from "@api/lib/access/staff";
import { approvalRepo, auditRepo, roleRepo, sessionRepo, staffRepo } from "@api/lib/db";
import type { ApprovalStatus } from "@api/lib/db/staff-entities";
import { AUDIT_PAGE_SIZE, parsePerPage } from "@eset/core/filters";

// Reads for the Access pages. Always fresh, always permission-checked.

const plain = <T,>(v: T): T => JSON.parse(JSON.stringify(v));
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function listStaff() {
  await requireStaff("staff.view");
  await ensureBuiltinRoles();
  const [users, roles] = await Promise.all([(await staffRepo()).find({ order: { createdAt: "ASC" } }), (await roleRepo()).find()]);
  const byId = new Map(roles.map((r) => [r.id, r]));
  return plain(
    users.map(({ passwordHash, ...u }) => {
      void passwordHash;
      return { ...u, roles: u.roleIds.map((id) => byId.get(id)).filter(Boolean).map((r) => ({ id: r!.id, name: r!.name })) };
    }),
  );
}

export async function getStaffMember(id: string) {
  await requireStaff("staff.view");
  if (!UUID.test(id)) return null;
  const u = await (await staffRepo()).findOneBy({ id });
  if (!u) return null;
  const { passwordHash, ...rest } = u;
  const { permissions, roles } = await permissionsFor(u);
  const sessions = await (await sessionRepo())
    .createQueryBuilder("s")
    .where("s.userId = :id AND s.revokedAt IS NULL AND s.expiresAt > now()", { id })
    .orderBy("s.createdAt", "DESC")
    .getMany();
  return plain({ ...rest, hasPassword: !!passwordHash, permissions, roles: roles.map((r) => ({ id: r.id, name: r.name })), sessions });
}

export async function listRoles() {
  await requireStaff("roles.view");
  await ensureBuiltinRoles();
  const [roles, users] = await Promise.all([(await roleRepo()).find({ order: { createdAt: "ASC" } }), (await staffRepo()).find()]);
  const order = (k: string | null) => (k ? ["owner", "manager", "content_editor", "sales", "feedback_staff", "viewer"].indexOf(k) : 99);
  return plain(
    roles
      .map((r) => ({
        ...r,
        builtin: !!builtinRole(r.builtinKey),
        permissions: rolePermissions(r),
        holders: users.filter((u) => u.roleIds.includes(r.id)).map((u) => ({ id: u.id, name: u.name, status: u.status })),
      }))
      .sort((a, b) => order(a.builtinKey) - order(b.builtinKey)),
  );
}

export async function getRole(id: string) {
  await requireStaff("roles.view");
  if (!UUID.test(id)) return null;
  return (await listRoles()).find((r) => r.id === id) ?? null;
}

export type ApprovalBox = "waiting" | "mine" | "history";

export async function listApprovals(box: ApprovalBox, status?: ApprovalStatus) {
  const staff = await requireStaff();
  await expireStale();
  const repo = await approvalRepo();
  const all = await repo.find({ order: { createdAt: "DESC" }, take: 300 });
  const waiting = all.filter((a) => a.status === "pending" && !cannotDecide(staff, a));
  const mine = all.filter((a) => a.requestedById === staff.id);
  // History is everyone's decisions, for people who can decide or audit.
  const canSeeAll = staff.permissions.includes("approvals.decide") || staff.permissions.includes("audit.view");
  const history = all.filter((a) => a.status !== "pending" && (canSeeAll || a.requestedById === staff.id));
  const pick = box === "waiting" ? waiting : box === "mine" ? mine : history;
  const rows = status && box !== "waiting" ? pick.filter((a) => a.status === status) : pick;
  return {
    rows: plain(rows.map((a) => ({ ...a, cannotDecide: cannotDecide(staff, a) }))),
    counts: { waiting: waiting.length, mine: mine.filter((a) => a.status === "pending").length, history: history.length },
    me: staff.id,
  };
}

export type AuditFilters = { who?: string; what?: string; target?: string; from?: string; to?: string; page: number; per?: number };
export { AUDIT_PAGE_SIZE as AUDIT_PAGE };

export async function listAudit(f: AuditFilters) {
  await requireStaff("audit.view");
  const qb = (await auditRepo()).createQueryBuilder("a");
  if (f.who) qb.andWhere("a.actorName ILIKE :who", { who: `%${f.who}%` });
  if (f.what) qb.andWhere(new Brackets((w) => w.where("a.action LIKE :what", { what: `${f.what}%` })));
  if (f.target) qb.andWhere("a.target ILIKE :t", { t: `%${f.target}%` });
  if (f.from) qb.andWhere("a.createdAt >= :from", { from: f.from });
  if (f.to) qb.andWhere("a.createdAt < (:to::date + 1)", { to: f.to });
  const size = parsePerPage(f.per, AUDIT_PAGE_SIZE);
  qb.orderBy("a.createdAt", "DESC").skip((f.page - 1) * size).take(size);
  const [rows, total] = await qb.getManyAndCount();
  return { rows: plain(rows), total, pages: Math.max(1, Math.ceil(total / size)) };
}
