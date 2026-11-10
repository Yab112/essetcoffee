import { applyDelete, applyPatch, applySave, applySettings, applySiteContent } from "@api/lib/access/content-changes";
import { applyCampaignSend } from "@api/lib/email/campaign-changes";
import type { Staff } from "@api/lib/access/staff";
import { applyInvite, applyRoleDelete, applyRoleUpdate, applySetRoles, applySetStatus } from "@api/lib/access/staff-changes";

// What runs when an approval request is approved (or waived). Each entry takes
// the stored payload; `actor` is whoever approved it, so the guard rules are
// re-checked against the approver at the moment of execution.

type Executor = (payload: never, actor: Staff) => Promise<Record<string, unknown>>;

const EXECUTORS: Record<string, Executor> = {
  "content.save": applySave as Executor,
  "content.patch": applyPatch as Executor,
  "content.delete": applyDelete as Executor,
  "settings.save": applySettings as Executor,
  "site.save": applySiteContent as Executor,
  "staff.invite": applyInvite as Executor,
  "staff.set_roles": applySetRoles as Executor,
  "staff.disable": applySetStatus as Executor,
  "staff.enable": applySetStatus as Executor,
  "role.update": applyRoleUpdate as Executor,
  "role.delete": applyRoleDelete as Executor,
  "email.send": applyCampaignSend as Executor,
};

export async function execute(action: string, payload: Record<string, unknown>, actor: Staff) {
  const fn = EXECUTORS[action];
  if (!fn) throw new Error(`Unknown action “${action}”.`);
  return fn(payload as never, actor);
}
