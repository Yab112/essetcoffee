import "server-only";
import { op } from "@/lib/api";
import type * as M from "@api/lib/data/feedback";

// Reads from the API (apps/api/src/lib/data/feedback.ts).
export { PAGE_SIZE, parseFilters } from "@eset/shared/filters";
export const listCategories = op<typeof M.listCategories>("lib/data/feedback#listCategories");
export const getFeedback = op<typeof M.getFeedback>("lib/data/feedback#getFeedback");
export const getDashboardStats = op<typeof M.getDashboardStats>("lib/data/feedback#getDashboardStats");
export const listFeedback = op<typeof M.listFeedback>("lib/data/feedback#listFeedback");
export type { DashboardStats, FeedbackFilters } from "@api/lib/data/feedback";
