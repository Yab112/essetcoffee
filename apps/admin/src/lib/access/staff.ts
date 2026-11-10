import "server-only";
import { op } from "@/lib/api";
import type * as M from "@api/lib/access/staff";

// Reads from the API (apps/api/src/lib/access/staff.ts).
export { AccessError, can, PASSWORD_RULE } from "@eset/shared/access/staff";
export const requireStaff = op<typeof M.requireStaff>("lib/access/staff#requireStaff");
export const currentStaff = op<typeof M.currentStaff>("lib/access/staff#currentStaff");
export type { Staff } from "@api/lib/access/staff";
