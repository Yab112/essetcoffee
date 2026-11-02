import "server-only";
import { createHash, randomBytes, scrypt as scryptCb, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { IsNull, MoreThan } from "typeorm";
import { auditRepo, roleRepo, sessionRepo, staffRepo, tokenRepo } from "@/lib/db";
import type { StaffRole, StaffUser, TokenKind } from "@/lib/db/staff-entities";
import { SESSION_COOKIE, SESSION_MAX_AGE, signSession, verifySession } from "@/lib/session-token";
import { BUILTIN_ROLES, builtinRole } from "./permissions";

// Staff identity for the admin: passwords, sessions, permission checks,
// one-time links and the audit log.

const scrypt = promisify(scryptCb) as (pw: string, salt: Buffer, len: number) => Promise<Buffer>;

export async function hashPassword(password: string) {
  const salt = randomBytes(16);
  const hash = await scrypt(password, salt, 64);
  return `${salt.toString("hex")}:${hash.toString("hex")}`;
}

export async function verifyPassword(password: string, stored: string | null) {
  // Always do the work, so a missing account and a wrong password take as long.
  const [saltHex, hashHex] = (stored ?? "00:00").split(":");
  const hash = await scrypt(password, Buffer.from(saltHex, "hex"), 64);
  const expected = Buffer.from(hashHex, "hex");
  return stored != null && expected.length === hash.length && timingSafeEqual(hash, expected);
}

export const PASSWORD_RULE = "At least 10 characters.";
export const passwordProblem = (pw: string) => (pw.length < 10 ? "Use at least 10 characters." : pw.length > 200 ? "That password is too long." : null);

// ---------- Roles ----------

/** Built-in role rows exist in the database so staff can hold them by id. */
export async function ensureBuiltinRoles() {
  const repo = await roleRepo();
  const existing = await repo.find();
  for (const r of BUILTIN_ROLES) {
    const row = existing.find((e) => e.builtinKey === r.key);
    if (!row) await repo.insert({ builtinKey: r.key, name: r.name, description: r.description, permissions: [] });
    else if (row.name !== r.name || row.description !== r.description)
      await repo.update(row.id, { name: r.name, description: r.description });
  }
}

export const rolePermissions = (role: Pick<StaffRole, "builtinKey" | "permissions">) =>
  builtinRole(role.builtinKey)?.permissions ?? role.permissions;

export async function permissionsFor(user: Pick<StaffUser, "roleIds">) {
  if (!user.roleIds.length) return { permissions: [] as string[], roles: [] as StaffRole[] };
  const roles = await (await roleRepo()).findBy(user.roleIds.map((id) => ({ id })));
  const permissions = [...new Set(roles.flatMap(rolePermissions))].sort();
  return { permissions, roles };
}

// ---------- Current staff member ----------

export type Staff = {
  id: string;
  name: string;
  email: string;
  sessionId: string;
  permissions: string[];
  roleNames: string[];
  isOwner: boolean;
  mustChangePassword: boolean;
};

/** The signed-in staff member, or null. Checked against the database once per request. */
export const currentStaff = cache(async (): Promise<Staff | null> => {
  const token = await verifySession((await cookies()).get(SESSION_COOKIE)?.value);
  if (!token) return null;
  // Both ids come from the signed cookie, so look them up together (one round trip, not two).
  const [session, user] = await Promise.all([
    sessionRepo().then((r) => r.findOneBy({ id: token.sessionId, userId: token.userId })),
    staffRepo().then((r) => r.findOneBy({ id: token.userId })),
  ]);
  if (!session || session.revokedAt || session.expiresAt < new Date()) return null;
  if (!user || user.status !== "active") return null;
  const { permissions, roles } = await permissionsFor(user);
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    sessionId: session.id,
    permissions,
    roleNames: roles.map((r) => r.name),
    isOwner: roles.some((r) => r.builtinKey === "owner"),
    mustChangePassword: user.mustChangePassword,
  };
});

export const can = (staff: Pick<Staff, "permissions"> | null, perm: string) => !!staff?.permissions.includes(perm);

export class AccessError extends Error {
  constructor(message = "You don’t have permission to do that.") {
    super(message);
    this.name = "AccessError";
  }
}

/**
 * Data-access-layer guard. Call at the top of every admin read and action.
 * Not signed in → sign-in page. Missing the permission → AccessError, and the
 * refusal is written to the audit log.
 */
export async function requireStaff(perm?: string): Promise<Staff> {
  const staff = await currentStaff();
  if (!staff) redirect("/admin/login");
  if (perm && !can(staff, perm)) {
    await audit(staff, "access.denied", null, { permission: perm });
    throw new AccessError(`You need the “${perm}” permission for this.`);
  }
  return staff;
}

// ---------- Sessions ----------

async function requestMeta() {
  const h = await headers();
  return {
    ip: (h.get("x-forwarded-for")?.split(",")[0] ?? h.get("x-real-ip") ?? "").trim().slice(0, 64) || null,
    userAgent: h.get("user-agent")?.slice(0, 400) ?? null,
  };
}

export async function startSession(user: Pick<StaffUser, "id">) {
  const meta = await requestMeta();
  const session = await (await sessionRepo()).save({
    userId: user.id,
    ...meta,
    expiresAt: new Date(Date.now() + SESSION_MAX_AGE * 1000),
  });
  (await cookies()).set(SESSION_COOKIE, await signSession(user.id, session.id), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });
  await (await staffRepo()).update(user.id, { lastLoginAt: new Date() });
}

export async function endSession() {
  const token = await verifySession((await cookies()).get(SESSION_COOKIE)?.value);
  if (token) await (await sessionRepo()).update({ id: token.sessionId }, { revokedAt: new Date() });
  (await cookies()).delete(SESSION_COOKIE);
}

/** Signs a person out on every device (used when disabling or resetting). */
export async function revokeAllSessions(userId: string) {
  await (await sessionRepo()).update({ userId, revokedAt: IsNull() }, { revokedAt: new Date() });
}

// ---------- Sign-in throttling ----------

const WINDOW_MS = 15 * 60 * 1000;

/** 5 failed attempts per email, or 25 per network address, in 15 minutes. */
export async function signInBlocked(email: string) {
  const { ip } = await requestMeta();
  const since = new Date(Date.now() - WINDOW_MS);
  const repo = await auditRepo();
  const byEmail = await repo
    .createQueryBuilder("a")
    .where("a.action = 'auth.login_failed' AND a.createdAt > :since AND a.target = :email", { since, email })
    .getCount();
  if (byEmail >= 5) return true;
  if (!ip) return false;
  const byIp = await repo
    .createQueryBuilder("a")
    .where("a.action = 'auth.login_failed' AND a.createdAt > :since AND a.ip = :ip", { since, ip })
    .getCount();
  return byIp >= 25;
}

// ---------- One-time links ----------

const TOKEN_TTL: Record<TokenKind, number> = { invite: 48 * 3600 * 1000, reset: 60 * 60 * 1000 };
const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");

/** Creates an invite or reset link token. Older unused links of the same kind stop working. */
export async function issueToken(userId: string, kind: TokenKind) {
  const repo = await tokenRepo();
  await repo.update({ userId, kind, usedAt: IsNull() }, { usedAt: new Date() });
  const raw = randomBytes(32).toString("base64url");
  await repo.insert({ userId, kind, tokenHash: sha256(raw), expiresAt: new Date(Date.now() + TOKEN_TTL[kind]) });
  return raw;
}

export async function findToken(raw: string, kind: TokenKind) {
  if (!/^[\w-]{20,80}$/.test(raw)) return null;
  return (await tokenRepo()).findOneBy({ tokenHash: sha256(raw), kind, usedAt: IsNull(), expiresAt: MoreThan(new Date()) });
}

export async function consumeToken(id: string) {
  await (await tokenRepo()).update(id, { usedAt: new Date() });
}

/**
 * Absolute link into the admin (for invite and reset emails). Uses
 * ADMIN_BASE_URL when set; otherwise the address this request came in on.
 */
export async function adminUrl(path: string) {
  let base = process.env.ADMIN_BASE_URL;
  if (!base) {
    const h = await headers();
    const host = h.get("x-forwarded-host") ?? h.get("host");
    base = host ? `${h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https")}://${host}` : (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000");
  }
  return `${base.replace(/\/$/, "")}${path}`;
}

// ---------- Audit ----------

const SECRET_KEYS = /pass|token|secret|hash/i;
function redact(v: unknown): unknown {
  if (Array.isArray(v)) return v.map(redact);
  if (v && typeof v === "object")
    return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, SECRET_KEYS.test(k) ? "[redacted]" : redact(x)]));
  return v;
}

/** Writes one line to the audit log. Never throws: logging must not break the action. */
export async function audit(
  actor: Pick<Staff, "id" | "name"> | null,
  action: string,
  target: string | null,
  details: Record<string, unknown> = {},
) {
  try {
    const meta = await requestMeta();
    await (await auditRepo()).insert({
      actorId: actor?.id ?? null,
      actorName: actor?.name ?? null,
      action,
      target,
      details: redact(details) as never,
      ...meta,
    });
  } catch (err) {
    console.error("audit failed", err);
  }
}
