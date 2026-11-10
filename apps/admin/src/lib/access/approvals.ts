import "server-only";
import { op } from "@/lib/api";
import type * as M from "@api/lib/access/approvals";

// Reads from the API (apps/api/src/lib/access/approvals.ts).
export const pendingByTarget = op<typeof M.pendingByTarget>("lib/access/approvals#pendingByTarget");
export const myPendingCount = op<typeof M.myPendingCount>("lib/access/approvals#myPendingCount");
export const waitingForMe = op<typeof M.waitingForMe>("lib/access/approvals#waitingForMe");
