import { refresh } from "@api/core/context";
import { z } from "zod";
import { cancel, decide, type Outcome } from "@api/lib/access/approvals";
import { PERMISSION_KEYS } from "@eset/shared/access/permissions";
import { AccessError, adminUrl, audit, issueToken, requireStaff, revokeAllSessions } from "@api/lib/access/staff";
import {
  proposeInvite,
  proposeRoleDelete,
  proposeRoleUpdate,
  proposeSetRoles,
  proposeSetStatus,
  sendInvite,
} from "@api/lib/access/staff-changes";
import { roleRepo, staffRepo } from "@api/lib/db";
import { getSiteName } from "@api/lib/content/site-name";
import { sendMail } from "@api/lib/mail";

// Actions behind the Access pages. Every result is a plain message the page
// shows inline: either it was done, or it is waiting for a second person.

export type AccessResult = { ok: true; message: string; link?: string | null } | { ok: false; error: string };

function describe(o: Outcome, done: string): AccessResult {
  if (o.kind === "pending")
    return { ok: true, message: `${o.replaced ? "Replaced your earlier request. " : ""}Sent for approval: another person with the right permission has to approve it.` };
  const link = (o.result.link as string | undefined) ?? null;
  return { ok: true, message: link ? `${done} Email isn’t set up, so copy this link and send it yourself:` : done, link };
}

async function run(fn: () => Promise<AccessResult>): Promise<AccessResult> {
  try {
    const r = await fn();
    refresh();
    return r;
  } catch (err) {
    if (err instanceof AccessError || (err instanceof Error && !("digest" in err))) return { ok: false, error: err.message };
    throw err;
  }
}

const uuid = z.uuid();
const uuids = z.array(z.uuid()).max(20);

// ---------- Staff ----------

export async function inviteStaff(input: { email: string; name: string; roleIds: string[] }) {
  const staff = await requireStaff("staff.manage");
  return run(async () => {
    const v = z.object({ email: z.email("Enter a valid email"), name: z.string().trim().min(2, "Enter their name").max(120), roleIds: uuids }).parse(input);
    return describe(await proposeInvite(staff, v), "Invite created.");
  });
}

export async function setStaffRoles(userId: string, roleIds: string[]) {
  const staff = await requireStaff("staff.manage");
  return run(async () => describe(await proposeSetRoles(staff, uuid.parse(userId), uuids.parse(roleIds)), "Roles updated."));
}

export async function setStaffStatus(userId: string, enable: boolean) {
  const staff = await requireStaff("staff.manage");
  return run(async () => describe(await proposeSetStatus(staff, uuid.parse(userId), enable), enable ? "Enabled." : "Disabled."));
}

/** A fresh invite link for someone who hasn't accepted yet. No approval: it grants nothing new. */
export async function resendInvite(userId: string) {
  const staff = await requireStaff("staff.manage");
  return run(async () => {
    const u = await (await staffRepo()).findOneBy({ id: uuid.parse(userId) });
    if (!u || u.status !== "invited") throw new AccessError("Only a pending invite can be sent again.");
    const r = await sendInvite(u);
    await audit(staff, "staff.invite_resent", `staff:${u.id}`);
    return { ok: true, message: r.link ? "New invite link (email isn’t set up, so send it yourself):" : `A new invite was emailed to ${u.email}.`, link: r.link };
  });
}

export async function sendResetLink(userId: string) {
  const staff = await requireStaff("staff.manage");
  return run(async () => {
    const u = await (await staffRepo()).findOneBy({ id: uuid.parse(userId) });
    if (!u || u.status !== "active") throw new AccessError("Only an active account can get a reset link.");
    if (u.id === staff.id) throw new AccessError("Change your own password on your account page.");
    const link = await adminUrl(`/admin/reset-password?token=${await issueToken(u.id, "reset")}`);
    const sent = await sendMail(u.email, `Reset your ${await getSiteName()} admin password`, `Hello ${u.name},\n\nReset your password here (works for one hour):\n\n${link}`);
    await audit(staff, "staff.reset_link_sent", `staff:${u.id}`, { emailed: sent });
    return { ok: true, message: sent ? `A reset link was emailed to ${u.email}.` : "Reset link (email isn’t set up, so send it yourself):", link: sent ? null : link };
  });
}

export async function signOutEverywhere(userId: string) {
  const staff = await requireStaff("staff.manage");
  return run(async () => {
    const id = uuid.parse(userId);
    await revokeAllSessions(id);
    await audit(staff, "staff.sessions_revoked", `staff:${id}`);
    return { ok: true, message: "Signed out on every device." };
  });
}

// ---------- Roles ----------

const roleInput = z.object({
  name: z.string().trim().min(2, "Give the role a name").max(80),
  description: z.string().trim().max(300),
  permissions: z.array(z.string()).max(PERMISSION_KEYS.length),
});

/** New roles need no approval: they grant nothing until someone is given them. */
export async function createRole(input: z.infer<typeof roleInput>): Promise<AccessResult & { id?: string }> {
  const staff = await requireStaff("roles.manage");
  try {
    const v = roleInput.parse(input);
    const perms = v.permissions.filter((p) => PERMISSION_KEYS.includes(p));
    const missing = perms.filter((p) => !staff.permissions.includes(p));
    if (missing.length) throw new AccessError("You can only add permissions you hold yourself.");
    const repo = await roleRepo();
    if (await repo.findOneBy({ name: v.name })) throw new AccessError("A role with that name already exists.");
    const role = await repo.save(repo.create({ name: v.name, description: v.description, permissions: perms, builtinKey: null }));
    const id = role.id;
    await audit(staff, "role.created", `role:${id}`, { name: v.name, permissions: perms });
    return { ok: true, message: "Role created.", id };
  } catch (err) {
    if (err instanceof AccessError || err instanceof z.ZodError) return { ok: false, error: err instanceof z.ZodError ? err.issues[0].message : err.message };
    throw err;
  }
}

export async function updateRole(roleId: string, input: z.infer<typeof roleInput>) {
  const staff = await requireStaff("roles.manage");
  return run(async () => describe(await proposeRoleUpdate(staff, uuid.parse(roleId), roleInput.parse(input)), "Role saved."));
}

export async function deleteRole(roleId: string) {
  const staff = await requireStaff("roles.manage");
  return run(async () => describe(await proposeRoleDelete(staff, uuid.parse(roleId)), "Role deleted."));
}

// ---------- Approvals ----------

export async function decideApproval(id: string, approve: boolean, note: string) {
  const staff = await requireStaff("approvals.decide");
  return run(async () => {
    const r = await decide(staff, uuid.parse(id), approve, note.trim() || null);
    if (r.status === "failed") return { ok: false, error: `Approved, but the change could not be applied: ${r.error}` };
    return { ok: true, message: r.status === "executed" ? "Approved and carried out." : "Rejected." };
  });
}

export async function cancelApproval(id: string) {
  const staff = await requireStaff();
  return run(async () => {
    await cancel(staff, uuid.parse(id));
    return { ok: true, message: "Request cancelled." };
  });
}
