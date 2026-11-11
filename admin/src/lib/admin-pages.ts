import "server-only";
import { op } from "@/lib/api";
import type * as M from "@api/ops/admin-pages";
import type * as X from "@api/ops/exports";

// Small reads for admin screens (api/src/ops/admin-pages.ts).
export const staffCount = op<typeof M.staffCount>("ops/admin-pages#staffCount");
export const checkLink = op<typeof M.checkLink>("ops/admin-pages#checkLink");
export const myRoleIds = op<typeof M.myRoleIds>("ops/admin-pages#myRoleIds");
export const mailInfo = op<typeof M.mailInfo>("ops/admin-pages#mailInfo");

// Spreadsheet downloads (api/src/ops/exports.ts).
export const feedbackCsv = op<typeof X.feedbackCsv>("ops/exports#feedbackCsv");
export const subscribersCsv = op<typeof X.subscribersCsv>("ops/exports#subscribersCsv");
export const menuCsv = op<typeof X.menuCsv>("ops/exports#menuCsv");
