import "server-only";
import { op } from "@/lib/api";
import type * as M from "@api/lib/email/context";

// Reads from the API (apps/api/src/lib/email/context.ts).
export const baseContext = op<typeof M.baseContext>("lib/email/context#baseContext");
