import "server-only";
import { op } from "@/lib/api";
import type * as M from "@api/lib/email/queue";

// Reads from the API (api/src/lib/email/queue.ts).
export { campaignBlocks } from "@eset/core/email/campaign";
export const sendingProgress = op<typeof M.sendingProgress>("lib/email/queue#sendingProgress");
