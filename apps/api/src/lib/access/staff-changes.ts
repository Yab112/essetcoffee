import { getSiteName } from "@api/lib/content/site-name";
import { roleRepo, staffRepo } from "@api/lib/db";
import type { StaffRole, StaffUser } from "@api/lib/db/staff-entities";
import { sendMail } from "@api/lib/mail";
import { requestChange, type Outcome } from "@api/lib/access/approvals";
import { builtinRole, permissionDef, PERMISSION_KEYS } from "@eset/shared/access/permissions";
import { AccessError, adminUrl, issueToken, permissionsFor, revokeAllSessions, rolePermissions, type Staff } from "@api/lib/access/staff";

// Changes to who has access. All of them need a second person's approval
// (inviting can be waived only while nobody else could approve). The guard
// rules below are checked when the change is requested AND again when it runs.

async function rolesById(ids: string[]) {
  return ids.length ? (await roleRepo()).findBy(ids.map((id) => ({ id }))) : [];
}

const isOwnerRole = (r: Pick<StaffRole, "builtinKey">) => r.builtinKey === "owner";

/** Rules shared by every change to a person's roles. */
async function checkRoleGrant(actor: Staff, targetUserId: string | null, roleIds: string[]) {
  if (targetUserId === actor.id) throw new AccessError("You can’t change your own access. Ask another owner or manager.");
  const roles = await rolesById(roleIds);
  if (roles.length !== roleIds.length) throw new AccessError("One of the selected roles no longer exists.");
  for (const r of roles) {
    const missing = rolePermissions(r).filter((p) => !actor.permissions.includes(p));
    if (missing.length)
      throw new AccessError(`You can only give roles whose permissions you hold yourself. “${r.name}” includes “${permissionDef(missing[0])?.label ?? missing[0]}”.`);
  }
  if (roles.some(isOwnerRole) && !actor.isOwner) throw new AccessError("Only an owner can make someone an owner.");
  return roles;
}

async function activeOwners(excluding?: string) {
  const owner = await (await roleRepo()).findOneBy({ builtinKey: "owner" });
  if (!owner) return 0;
  const users = await (await staffRepo()).findBy({ status: "active" });
  return users.filter((u) => u.id !== excluding && u.roleIds.includes(owner.id)).length;
}

async function targetUser(id: string) {
  const u = await (await staffRepo()).findOneBy({ id });
  if (!u) throw new AccessError("That staff member no longer exists.");
  return u;
}

async function userIsOwner(u: StaffUser) {
  return (await rolesById(u.roleIds)).some(isOwnerRole);
}

const roleNames = async (ids: string[]) => (await rolesById(ids)).map((r) => r.name);
const publicUser = (u: StaffUser) => ({ id: u.id, name: u.name, email: u.email, status: u.status, roleIds: u.roleIds });

// ---------- Invite ----------

export async function proposeInvite(actor: Staff, input: { email: string; name: string; roleIds: string[] }): Promise<Outcome> {
  const email = input.email.trim().toLowerCase();
  if (await (await staffRepo()).findOneBy({ email })) throw new AccessError("Someone with that email already has an account.");
  await checkRoleGrant(actor, null, input.roleIds);
  const names = await roleNames(input.roleIds);
  return requestChange(actor, {
    action: "staff.invite",
    target: `staff:new:${email}`,
    title: `Invite ${input.name} (${email})`,
    summary: names.length ? `Gives the role${names.length > 1 ? "s" : ""} ${names.join(", ")}.` : "No roles yet: they will be able to sign in but see nothing.",
    payload: { email, name: input.name.trim(), roleIds: input.roleIds, roleNames: names },
  });
}

export async function applyInvite(p: { email: string; name: string; roleIds: string[] }, actor: Staff) {
  const repo = await staffRepo();
  if (await repo.findOneBy({ email: p.email })) throw new Error("Someone with that email already has an account.");
  await checkRoleGrant(actor, null, p.roleIds);
  const user = await repo.save({ email: p.email, name: p.name, roleIds: p.roleIds, status: "invited", passwordHash: null } as StaffUser);
  return sendInvite(user);
}

/** Issues a fresh invite link and emails it if email is set up. */
export async function sendInvite(user: Pick<StaffUser, "id" | "email" | "name">) {
  const link = await adminUrl(`/admin/accept-invite?token=${await issueToken(user.id, "invite")}`);
  const name = await getSiteName();
  const sent = await sendMail(
    user.email,
    `You’re invited to the ${name} admin`,
    `Hello ${user.name},\n\nYou have been given access to the ${name} admin. Set your password here (the link works for 48 hours):\n\n${link}\n\nIf you weren’t expecting this, you can ignore this email.`,
  );
  return { userId: user.id, emailed: sent, link: sent ? null : link };
}

// ---------- Roles of a person ----------

export async function proposeSetRoles(actor: Staff, userId: string, roleIds: string[]): Promise<Outcome> {
  const u = await targetUser(userId);
  const roles = await checkRoleGrant(actor, userId, roleIds);
  const wasOwner = await userIsOwner(u);
  if (wasOwner && !actor.isOwner) throw new AccessError("Only an owner can change another owner’s roles.");
  if (wasOwner && !roles.some(isOwnerRole) && (await activeOwners(userId)) === 0)
    throw new AccessError("There must always be at least one active owner.");

  const before = await permissionsFor(u);
  const after = [...new Set(roles.flatMap(rolePermissions))];
  const gains = after.filter((p) => !before.permissions.includes(p));
  return requestChange(actor, {
    action: "staff.set_roles",
    target: `staff:${userId}`,
    title: `Change roles for ${u.name}`,
    summary: `${before.roles.map((r) => r.name).join(", ") || "No roles"} → ${roles.map((r) => r.name).join(", ") || "No roles"}.`,
    payload: { userId, roleIds, roleNames: roles.map((r) => r.name) },
    before: { roles: before.roles.map((r) => r.name), permissions: before.permissions },
    beneficiaries: gains.length ? [userId] : [],
  });
}

export async function applySetRoles(p: { userId: string; roleIds: string[] }, actor: Staff) {
  const u = await targetUser(p.userId);
  const roles = await checkRoleGrant(actor, p.userId, p.roleIds);
  if ((await userIsOwner(u)) && !roles.some(isOwnerRole) && (await activeOwners(p.userId)) === 0)
    throw new Error("There must always be at least one active owner.");
  await (await staffRepo()).update(p.userId, { roleIds: p.roleIds });
  return { user: publicUser({ ...u, roleIds: p.roleIds }) };
}

// ---------- Disable / enable ----------

export async function proposeSetStatus(actor: Staff, userId: string, enable: boolean): Promise<Outcome> {
  if (userId === actor.id) throw new AccessError("You can’t disable or enable your own account.");
  const u = await targetUser(userId);
  if (await userIsOwner(u)) {
    if (!actor.isOwner) throw new AccessError("Only an owner can disable or enable another owner.");
    if (!enable && (await activeOwners(userId)) === 0) throw new AccessError("There must always be at least one active owner.");
  }
  return requestChange(actor, {
    action: enable ? "staff.enable" : "staff.disable",
    target: `staff:${userId}`,
    title: `${enable ? "Enable" : "Disable"} ${u.name}`,
    summary: enable ? "They will be able to sign in again." : "Signs them out everywhere and blocks sign-in.",
    payload: { userId, enable },
    before: { status: u.status },
    beneficiaries: enable ? [userId] : [],
  });
}

export async function applySetStatus(p: { userId: string; enable: boolean }) {
  const u = await targetUser(p.userId);
  if (!p.enable && (await userIsOwner(u)) && (await activeOwners(p.userId)) === 0) throw new Error("There must always be at least one active owner.");
  await (await staffRepo()).update(p.userId, { status: p.enable ? (u.passwordHash ? "active" : "invited") : "disabled" });
  if (!p.enable) await revokeAllSessions(p.userId);
  return {};
}

// ---------- Roles ----------

export async function proposeRoleUpdate(actor: Staff, roleId: string, input: { name: string; description: string; permissions: string[] }): Promise<Outcome> {
  const role = await (await roleRepo()).findOneBy({ id: roleId });
  if (!role) throw new AccessError("That role no longer exists.");
  if (builtinRole(role.builtinKey)) throw new AccessError("Built-in roles can’t be edited. Duplicate it and change the copy.");
  const perms = input.permissions.filter((p) => PERMISSION_KEYS.includes(p));
  const missing = perms.filter((p) => !actor.permissions.includes(p));
  if (missing.length) throw new AccessError(`You can only add permissions you hold yourself (“${permissionDef(missing[0])?.label}”).`);

  const added = perms.filter((p) => !role.permissions.includes(p));
  const removed = role.permissions.filter((p) => !perms.includes(p));
  if (added.length && (await (await staffRepo()).findOneBy({ id: actor.id }))?.roleIds.includes(roleId))
    throw new AccessError("You can’t add permissions to a role you hold yourself.");

  // Renames and descriptions apply at once; permission changes need approval.
  if (!added.length && !removed.length) {
    await (await roleRepo()).update(roleId, { name: input.name, description: input.description });
    return { kind: "waived", result: { renamed: true } };
  }
  const holders = (await (await staffRepo()).find()).filter((u) => u.roleIds.includes(roleId)).map((u) => u.id);
  return requestChange(actor, {
    action: "role.update",
    target: `role:${roleId}`,
    title: `Change permissions of “${input.name}”`,
    summary: [added.length && `Adds ${added.length}`, removed.length && `removes ${removed.length}`].filter(Boolean).join(", ") + " permission(s).",
    payload: { roleId, name: input.name, description: input.description, permissions: perms },
    before: { name: role.name, description: role.description, permissions: role.permissions },
    beneficiaries: added.length ? holders : [],
  });
}

export async function applyRoleUpdate(p: { roleId: string; name: string; description: string; permissions: string[] }) {
  await (await roleRepo()).update(p.roleId, { name: p.name, description: p.description, permissions: p.permissions });
  return {};
}

export async function proposeRoleDelete(actor: Staff, roleId: string): Promise<Outcome> {
  const role = await (await roleRepo()).findOneBy({ id: roleId });
  if (!role) throw new AccessError("That role no longer exists.");
  if (builtinRole(role.builtinKey)) throw new AccessError("Built-in roles can’t be deleted.");
  const holders = (await (await staffRepo()).find()).filter((u) => u.roleIds.includes(roleId));
  if (!holders.length) {
    await (await roleRepo()).delete({ id: roleId });
    return { kind: "waived", result: { deleted: true } };
  }
  return requestChange(actor, {
    action: "role.delete",
    target: `role:${roleId}`,
    title: `Delete role “${role.name}”`,
    summary: `${holders.length} person(s) hold it and will lose its permissions: ${holders.map((h) => h.name).join(", ")}.`,
    payload: { roleId },
    before: { name: role.name, permissions: role.permissions },
  });
}

export async function applyRoleDelete(p: { roleId: string }) {
  const repo = await staffRepo();
  for (const u of (await repo.find()).filter((x) => x.roleIds.includes(p.roleId)))
    await repo.update(u.id, { roleIds: u.roleIds.filter((r) => r !== p.roleId) });
  await (await roleRepo()).delete({ id: p.roleId });
  return {};
}
