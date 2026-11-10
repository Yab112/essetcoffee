import { EntitySchema } from "typeorm";
import type { StaffUser, StaffSession, StaffToken, StaffRole, ApprovalRequest, AuditEntry } from "@eset/shared/types/staff";

export * from "@eset/shared/types/staff";

const uuidPk = { type: "uuid" as const, primary: true, generated: "uuid" as const };
const created = { type: "timestamptz" as const, createDate: true, name: "created_at" };
const updated = { type: "timestamptz" as const, updateDate: true, name: "updated_at" };

export const StaffUserEntity = new EntitySchema<StaffUser>({
  name: "StaffUser",
  tableName: "staff_users",
  columns: {
    id: uuidPk,
    email: { type: "varchar", length: 200, unique: true },
    name: { type: "varchar", length: 120 },
    passwordHash: { type: "varchar", length: 300, nullable: true, name: "password_hash" },
    status: { type: "varchar", length: 16, default: "invited" },
    roleIds: { type: "uuid", array: true, default: () => "'{}'", name: "role_ids" },
    mustChangePassword: { type: "boolean", default: false, name: "must_change_password" },
    lastLoginAt: { type: "timestamptz", nullable: true, name: "last_login_at" },
    createdAt: created,
    updatedAt: updated,
  },
});

export const StaffSessionEntity = new EntitySchema<StaffSession>({
  name: "StaffSession",
  tableName: "staff_sessions",
  columns: {
    id: uuidPk,
    userId: { type: "uuid", name: "user_id" },
    ip: { type: "varchar", length: 64, nullable: true },
    userAgent: { type: "varchar", length: 400, nullable: true, name: "user_agent" },
    expiresAt: { type: "timestamptz", name: "expires_at" },
    revokedAt: { type: "timestamptz", nullable: true, name: "revoked_at" },
    createdAt: created,
  },
  indices: [{ columns: ["userId"] }],
});

export const StaffTokenEntity = new EntitySchema<StaffToken>({
  name: "StaffToken",
  tableName: "staff_tokens",
  columns: {
    id: uuidPk,
    userId: { type: "uuid", name: "user_id" },
    kind: { type: "varchar", length: 16 },
    tokenHash: { type: "varchar", length: 64, unique: true, name: "token_hash" },
    expiresAt: { type: "timestamptz", name: "expires_at" },
    usedAt: { type: "timestamptz", nullable: true, name: "used_at" },
    createdAt: created,
  },
  // issueToken() retires a person's older links of the same kind.
  indices: [{ name: "idx_staff_tokens_user_kind", columns: ["userId", "kind"] }],
});

export const StaffRoleEntity = new EntitySchema<StaffRole>({
  name: "StaffRole",
  tableName: "staff_roles",
  columns: {
    id: uuidPk,
    builtinKey: { type: "varchar", length: 40, nullable: true, unique: true, name: "builtin_key" },
    name: { type: "varchar", length: 80 },
    description: { type: "varchar", length: 300, default: "" },
    permissions: { type: "varchar", array: true, default: () => "'{}'" },
    createdAt: created,
    updatedAt: updated,
  },
});

export const ApprovalRequestEntity = new EntitySchema<ApprovalRequest>({
  name: "ApprovalRequest",
  tableName: "approval_requests",
  columns: {
    id: uuidPk,
    action: { type: "varchar", length: 60 },
    title: { type: "varchar", length: 200 },
    summary: { type: "text", default: "" },
    target: { type: "varchar", length: 120 },
    payload: { type: "jsonb", default: () => "'{}'" },
    before: { type: "jsonb", nullable: true },
    approverPermission: { type: "varchar", length: 60, name: "approver_permission" },
    status: { type: "varchar", length: 16, default: "pending" },
    requestedById: { type: "uuid", name: "requested_by_id" },
    requestedByName: { type: "varchar", length: 120, name: "requested_by_name" },
    decidedById: { type: "uuid", nullable: true, name: "decided_by_id" },
    decidedByName: { type: "varchar", length: 120, nullable: true, name: "decided_by_name" },
    decisionNote: { type: "text", nullable: true, name: "decision_note" },
    result: { type: "jsonb", nullable: true },
    error: { type: "text", nullable: true },
    expiresAt: { type: "timestamptz", name: "expires_at" },
    decidedAt: { type: "timestamptz", nullable: true, name: "decided_at" },
    executedAt: { type: "timestamptz", nullable: true, name: "executed_at" },
    createdAt: created,
  },
  indices: [{ columns: ["status", "createdAt"] }, { columns: ["target"] }],
});

export const AuditEntryEntity = new EntitySchema<AuditEntry>({
  name: "AuditEntry",
  tableName: "staff_audit_log",
  columns: {
    id: uuidPk,
    actorId: { type: "uuid", nullable: true, name: "actor_id" },
    actorName: { type: "varchar", length: 120, nullable: true, name: "actor_name" },
    action: { type: "varchar", length: 80 },
    target: { type: "varchar", length: 160, nullable: true },
    details: { type: "jsonb", default: () => "'{}'" },
    ip: { type: "varchar", length: 64, nullable: true },
    userAgent: { type: "varchar", length: 400, nullable: true, name: "user_agent" },
    createdAt: created,
  },
  indices: [
    { columns: ["createdAt"] },
    { columns: ["action"] },
    // Sign-in throttling: failed attempts for one email (or address) in the last 15 minutes.
    { name: "idx_audit_action_target_time", columns: ["action", "target", "createdAt"] },
    { name: "idx_audit_action_ip_time", columns: ["action", "ip", "createdAt"] },
  ],
});
