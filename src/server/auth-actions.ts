"use server";

import { timingSafeEqual } from "node:crypto";
import { redirect } from "next/navigation";
import { z } from "zod";
import {
  audit,
  currentStaff,
  endSession,
  ensureBuiltinRoles,
  findToken,
  hashPassword,
  issueToken,
  adminUrl,
  passwordProblem,
  requireStaff,
  revokeAllSessions,
  signInBlocked,
  startSession,
  consumeToken,
  verifyPassword,
} from "@/lib/access/staff";
import { roleRepo, staffRepo } from "@/lib/db";
import { getSiteName } from "@/lib/content/site-name";
import { sendMail } from "@/lib/mail";

// Sign-in and account flows for staff. Messages never reveal whether an email
// belongs to a staff member.

export type AuthState = { error?: string; ok?: boolean; email?: string; message?: string } | undefined;

const safeNext = (n: FormDataEntryValue | null) => {
  const s = String(n ?? "");
  return /^\/admin(\/[\w\-/?=&.%]*)?$/.test(s) ? s : "/admin";
};

export async function login(_: AuthState, f: FormData): Promise<AuthState> {
  const email = String(f.get("email") ?? "").trim().toLowerCase();
  const password = String(f.get("password") ?? "");
  if (!email || !password) return { error: "Enter your email and password.", email };
  if (await signInBlocked(email)) {
    await audit(null, "auth.login_blocked", email);
    return { error: "Too many attempts. Wait 15 minutes, or reset your password.", email };
  }
  const user = await (await staffRepo()).findOneBy({ email });
  const ok = await verifyPassword(password, user?.passwordHash ?? null);
  if (!user || !ok || user.status !== "active") {
    await audit(user ? { id: user.id, name: user.name } : null, "auth.login_failed", email, {
      reason: !user ? "unknown" : !ok ? "password" : user.status,
    });
    return {
      error: user?.status === "disabled" && ok ? "This account is disabled. Ask an owner to enable it." : "That email and password don’t match.",
      email,
    };
  }
  await startSession(user);
  await audit({ id: user.id, name: user.name }, "auth.login", email);
  redirect(safeNext(f.get("next")));
}

export async function logout() {
  const staff = await currentStaff();
  await endSession();
  if (staff) await audit(staff, "auth.logout", staff.email);
  redirect("/admin/login");
}

// ---------- First owner ----------

/**
 * Creates the first owner account. Only works while there are no staff at all,
 * and needs the setup key (the ADMIN_PASSWORD environment variable), so a
 * stranger finding the page cannot claim the admin.
 */
export async function setupOwner(_: AuthState, f: FormData): Promise<AuthState> {
  const repo = await staffRepo();
  if ((await repo.count()) > 0) return { error: "The admin is already set up. Sign in instead." };
  if (await signInBlocked("setup")) return { error: "Too many attempts. Wait 15 minutes." };
  const key = process.env.ADMIN_PASSWORD;
  const given = Buffer.from(String(f.get("setupKey") ?? ""));
  if (!key || given.length !== Buffer.byteLength(key) || !timingSafeEqual(given, Buffer.from(key))) {
    await audit(null, "auth.login_failed", "setup", { reason: "setup_key" });
    return { error: "The setup key is not correct." };
  }
  const parsed = z
    .object({ name: z.string().trim().min(2, "Enter your name"), email: z.email("Enter a valid email") })
    .safeParse({ name: f.get("name"), email: String(f.get("email") ?? "").trim().toLowerCase() });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const password = String(f.get("password") ?? "");
  const problem = passwordProblem(password);
  if (problem) return { error: problem, email: parsed.data.email };

  await ensureBuiltinRoles();
  const owner = await (await roleRepo()).findOneByOrFail({ builtinKey: "owner" });
  const user = await repo.save(
    repo.create({
      email: parsed.data.email,
      name: parsed.data.name,
      passwordHash: await hashPassword(password),
      status: "active",
      roleIds: [owner.id],
    }),
  );
  await audit(user, "staff.setup_owner", `staff:${user.id}`);
  await startSession(user);
  redirect("/admin");
}

// ---------- Invite and reset links ----------

export async function acceptInvite(_: AuthState, f: FormData): Promise<AuthState> {
  const token = await findToken(String(f.get("token") ?? ""), "invite");
  if (!token) return { error: "This invite link has expired or was already used. Ask for a new one." };
  const password = String(f.get("password") ?? "");
  const problem = passwordProblem(password);
  if (problem) return { error: problem };
  if (password !== String(f.get("confirm") ?? "")) return { error: "The two passwords don’t match." };
  const repo = await staffRepo();
  const user = await repo.findOneBy({ id: token.userId });
  if (!user || user.status === "disabled") return { error: "This account is not available. Ask an owner." };
  await repo.update(user.id, { passwordHash: await hashPassword(password), status: "active", mustChangePassword: false });
  await consumeToken(token.id);
  await audit({ id: user.id, name: user.name }, "staff.invite_accepted", `staff:${user.id}`);
  await startSession(user);
  redirect("/admin");
}

export async function resetPassword(_: AuthState, f: FormData): Promise<AuthState> {
  const token = await findToken(String(f.get("token") ?? ""), "reset");
  if (!token) return { error: "This reset link has expired or was already used. Ask for a new one." };
  const password = String(f.get("password") ?? "");
  const problem = passwordProblem(password);
  if (problem) return { error: problem };
  if (password !== String(f.get("confirm") ?? "")) return { error: "The two passwords don’t match." };
  const repo = await staffRepo();
  const user = await repo.findOneBy({ id: token.userId });
  if (!user || user.status !== "active") return { error: "This account is not available. Ask an owner." };
  await repo.update(user.id, { passwordHash: await hashPassword(password), mustChangePassword: false });
  await consumeToken(token.id);
  await revokeAllSessions(user.id);
  await audit({ id: user.id, name: user.name }, "auth.password_reset", `staff:${user.id}`);
  await startSession(user);
  redirect("/admin");
}

/** Always answers the same, so it can't be used to find out who is on staff. */
export async function forgotPassword(_: AuthState, f: FormData): Promise<AuthState> {
  const email = String(f.get("email") ?? "").trim().toLowerCase();
  const same = { ok: true, message: "If that email belongs to a staff account, a reset link is on its way. It works for one hour." };
  if (!email || (await signInBlocked(email))) return same;
  const user = await (await staffRepo()).findOneBy({ email });
  if (user?.status === "active") {
    const link = await adminUrl(`/admin/reset-password?token=${await issueToken(user.id, "reset")}`);
    await sendMail(user.email, `Reset your ${await getSiteName()} admin password`, `Hello ${user.name},\n\nReset your password here (the link works for one hour):\n\n${link}\n\nIf you didn’t ask for this, ignore this email.`);
    await audit({ id: user.id, name: user.name }, "auth.reset_requested", email);
  } else await audit(null, "auth.login_failed", email, { reason: "reset_unknown" });
  return same;
}

export async function changePassword(_: AuthState, f: FormData): Promise<AuthState> {
  const staff = await requireStaff();
  const repo = await staffRepo();
  const user = await repo.findOneByOrFail({ id: staff.id });
  if (!(await verifyPassword(String(f.get("current") ?? ""), user.passwordHash))) return { error: "Your current password is not correct." };
  const password = String(f.get("password") ?? "");
  const problem = passwordProblem(password);
  if (problem) return { error: problem };
  if (password !== String(f.get("confirm") ?? "")) return { error: "The two passwords don’t match." };
  await repo.update(user.id, { passwordHash: await hashPassword(password), mustChangePassword: false });
  await audit(staff, "auth.password_changed", `staff:${staff.id}`);
  return { ok: true, message: "Password changed." };
}
