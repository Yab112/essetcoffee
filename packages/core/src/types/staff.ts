// Staff access: who can sign in to the admin, what each person may do, the
// second-person approval queue, and the audit log. Same Postgres database as
// the website content and guest feedback.

export const STAFF_STATUSES = ["invited", "active", "disabled"] as const;
export type StaffStatus = (typeof STAFF_STATUSES)[number];

export interface StaffUser {
  id: string;
  email: string;
  name: string;
  /** scrypt hash, "salt:hash" in hex. Null until an invite is accepted. */
  passwordHash: string | null;
  status: StaffStatus;
  roleIds: string[];
  mustChangePassword: boolean;
  lastLoginAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface StaffSession {
  id: string;
  userId: string;
  ip: string | null;
  userAgent: string | null;
  expiresAt: Date;
  revokedAt: Date | null;
  createdAt: Date;
}

export const TOKEN_KINDS = ["invite", "reset"] as const;
export type TokenKind = (typeof TOKEN_KINDS)[number];

export interface StaffToken {
  id: string;
  userId: string;
  kind: TokenKind;
  /** sha256 of the token in the link; the token itself is never stored. */
  tokenHash: string;
  expiresAt: Date;
  usedAt: Date | null;
  createdAt: Date;
}

export interface StaffRole {
  id: string;
  /** Set for the built-in roles, whose permissions come from code. */
  builtinKey: string | null;
  name: string;
  description: string;
  /** Permission keys, for custom roles. Built-in roles ignore this column. */
  permissions: string[];
  createdAt: Date;
  updatedAt: Date;
}

export const APPROVAL_STATUSES = ["pending", "approved", "rejected", "cancelled", "expired", "executed", "failed"] as const;
export type ApprovalStatus = (typeof APPROVAL_STATUSES)[number];

export interface ApprovalRequest {
  id: string;
  action: string;
  title: string;
  summary: string;
  /** What it changes, e.g. "coffee:<id>" or "staff:<id>". */
  target: string;
  /** Everything needed to carry the change out once approved. */
  payload: Record<string, unknown>;
  /** The record as it was when the request was made, for the comparison. */
  before: Record<string, unknown> | null;
  approverPermission: string;
  status: ApprovalStatus;
  requestedById: string;
  requestedByName: string;
  decidedById: string | null;
  decidedByName: string | null;
  decisionNote: string | null;
  result: Record<string, unknown> | null;
  error: string | null;
  expiresAt: Date;
  decidedAt: Date | null;
  executedAt: Date | null;
  createdAt: Date;
}

export interface AuditEntry {
  id: string;
  actorId: string | null;
  actorName: string | null;
  action: string;
  target: string | null;
  details: Record<string, unknown>;
  ip: string | null;
  userAgent: string | null;
  createdAt: Date;
}
