import "server-only";
import { op } from "@/lib/api";
import type * as M from "@api/lib/data/waiting";

// Reads from the API (apps/api/src/lib/data/waiting.ts).
export const waitingChange = op<typeof M.waitingChange>("lib/data/waiting#waitingChange");
export const waitingForList = op<typeof M.waitingForList>("lib/data/waiting#waitingForList");
export type { RowWaiting } from "@api/lib/data/waiting";
