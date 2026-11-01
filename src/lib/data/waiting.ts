import "server-only";
import type { WaitingChange } from "@/components/admin/form-kit";
import { pendingByTarget } from "@/lib/access/approvals";
import { currentStaff } from "@/lib/access/staff";

// Changes to website content waiting for a second person's approval, shaped
// for the admin pages: the notice on an editor and the badges on list rows.

export type ContentTargetKind = "coffee" | "origin" | "post" | "team";

/** The waiting change to one item (e.g. "coffee:<id>", "settings:site"), or null. */
export async function waitingChange(target: string): Promise<WaitingChange | null> {
  const [map, staff] = await Promise.all([pendingByTarget(target), currentStaff()]);
  const a = map.get(target);
  if (!a) return null;
  return { id: a.id, by: a.requestedByName, at: new Date(a.createdAt).toISOString(), mine: !!staff && a.requestedById === staff.id };
}

export type RowWaiting = "change" | "delete";

/**
 * Waiting changes for a whole list: item id → kind of change, plus how many
 * new items (not yet created) are waiting.
 */
export async function waitingForList(kind: ContentTargetKind) {
  const map = await pendingByTarget(`${kind}:`);
  const byId = new Map<string, RowWaiting>();
  let created = 0;
  for (const [target, a] of map) {
    const rest = target.slice(kind.length + 1);
    if (rest.startsWith("new:")) created++;
    else byId.set(rest, a.action === "content.delete" ? "delete" : "change");
  }
  return { byId, created };
}
