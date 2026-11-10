import "server-only";
import { permissionDef } from "@eset/shared/access/permissions";
import type { Staff } from "@/lib/access/staff";

/** Roles shaped for the role picker, with whether this staff member may grant each. */
export function pickableRoles(staff: Staff, roles: { id: string; name: string; description: string; builtinKey: string | null; permissions: string[] }[]) {
  return roles.map((r) => {
    const missing = r.permissions.find((p) => !staff.permissions.includes(p));
    const ownerOnly = r.builtinKey === "owner" && !staff.isOwner;
    return {
      id: r.id,
      name: r.name,
      description: r.description,
      grantable: !missing && !ownerOnly,
      why: ownerOnly ? "Only an owner can give this role." : missing ? `Includes “${permissionDef(missing)?.label ?? missing}”, which you don’t hold.` : undefined,
    };
  });
}
