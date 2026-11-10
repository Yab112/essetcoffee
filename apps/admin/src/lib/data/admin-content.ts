import "server-only";
import { op } from "@/lib/api";
import type * as M from "@api/lib/data/admin-content";

// Reads from the API (apps/api/src/lib/data/admin-content.ts).
export { parseInquiryFilters } from "@eset/shared/filters";
export const adminGetCoffee = op<typeof M.adminGetCoffee>("lib/data/admin-content#adminGetCoffee");
export const adminListOrigins = op<typeof M.adminListOrigins>("lib/data/admin-content#adminListOrigins");
export const adminListCoffees = op<typeof M.adminListCoffees>("lib/data/admin-content#adminListCoffees");
export const adminGetInquiry = op<typeof M.adminGetInquiry>("lib/data/admin-content#adminGetInquiry");
export const adminListInquiries = op<typeof M.adminListInquiries>("lib/data/admin-content#adminListInquiries");
export const adminGetPost = op<typeof M.adminGetPost>("lib/data/admin-content#adminGetPost");
export const adminListPosts = op<typeof M.adminListPosts>("lib/data/admin-content#adminListPosts");
export const adminGetOrigin = op<typeof M.adminGetOrigin>("lib/data/admin-content#adminGetOrigin");
export const adminOverview = op<typeof M.adminOverview>("lib/data/admin-content#adminOverview");
export const adminGetSettings = op<typeof M.adminGetSettings>("lib/data/admin-content#adminGetSettings");
export const adminGetTeamMember = op<typeof M.adminGetTeamMember>("lib/data/admin-content#adminGetTeamMember");
export const adminListTeam = op<typeof M.adminListTeam>("lib/data/admin-content#adminListTeam");
