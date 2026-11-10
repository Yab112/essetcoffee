import { findToken, requireStaff } from "@api/lib/access/staff";
import { staffRepo } from "@api/lib/db";
import type { TokenKind } from "@api/lib/db/staff-entities";
import { mailTransport, transportLabel } from "@api/lib/mail";

// Small reads for admin screens that used to query the database directly.

/** How many staff accounts exist (0 → the sign-in page sends people to first-owner setup). */
export async function staffCount(): Promise<number> {
  return (await staffRepo()).count();
}

/** Who an invite or reset link belongs to, or null when it has expired or was used. */
export async function checkLink(raw: string, kind: TokenKind): Promise<{ name: string; email: string } | null> {
  const token = await findToken(String(raw ?? ""), kind);
  if (!token) return null;
  const user = await (await staffRepo()).findOneBy({ id: token.userId });
  return user ? { name: user.name, email: user.email } : null;
}

/** The signed-in staff member's role ids. */
export async function myRoleIds(): Promise<string[]> {
  const staff = await requireStaff();
  return (await (await staffRepo()).findOneBy({ id: staff.id }))?.roleIds ?? [];
}

/** How email goes out from the server ("gmail-api", "smtp" or "none") and its name for people. */
export async function mailInfo() {
  await requireStaff("email.view");
  const transport = mailTransport();
  return { transport, label: transportLabel(transport) };
}
