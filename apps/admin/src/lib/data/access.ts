import "server-only";
import { op } from "@/lib/api";
import type * as M from "@api/lib/data/access";

// Reads from the API (apps/api/src/lib/data/access.ts).
export const listAudit = op<typeof M.listAudit>("lib/data/access#listAudit");
export const listRoles = op<typeof M.listRoles>("lib/data/access#listRoles");
export const getRole = op<typeof M.getRole>("lib/data/access#getRole");
export const getStaffMember = op<typeof M.getStaffMember>("lib/data/access#getStaffMember");
export const listStaff = op<typeof M.listStaff>("lib/data/access#listStaff");
export const listApprovals = op<typeof M.listApprovals>("lib/data/access#listApprovals");
export type { ApprovalBox } from "@api/lib/data/access";
