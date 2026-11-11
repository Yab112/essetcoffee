import * as approvals from "@api/lib/access/approvals";
import * as staff from "@api/lib/access/staff";
import * as adminBrand from "@api/lib/content/admin-brand";
import * as brand from "@api/lib/content/brand";
import * as copy from "@api/lib/content/copy";
import * as media from "@api/lib/content/media";
import * as siteName from "@api/lib/content/site-name";
import * as dataAccess from "@api/lib/data/access";
import * as adminContent from "@api/lib/data/admin-content";
import * as dataEmail from "@api/lib/data/email";
import * as dataFeedback from "@api/lib/data/feedback";
import * as dataLocations from "@api/lib/data/locations";
import * as dataMenu from "@api/lib/data/menu";
import * as site from "@api/lib/data/site";
import * as waiting from "@api/lib/data/waiting";
import * as emailContext from "@api/lib/email/context";
import * as queue from "@api/lib/email/queue";
import * as i18n from "@api/lib/i18n";
import * as accessActions from "@api/ops/access-actions";
import * as adminActions from "@api/ops/admin-actions";
import * as adminPages from "@api/ops/admin-pages";
import * as authActions from "@api/ops/auth-actions";
import * as contentActions from "@api/ops/content-actions";
import * as emailActions from "@api/ops/email-actions";
import * as exportsOps from "@api/ops/exports";
import * as feedbackSubmit from "@api/ops/feedback-submit";
import * as inquirySubmit from "@api/ops/inquiry-submit";
import * as locationActions from "@api/ops/location-actions";
import * as menuActions from "@api/ops/menu-actions";
import * as newsletterActions from "@api/ops/newsletter-actions";
import * as siteContentActions from "@api/ops/site-content-actions";

// Every function the website and the admin may call, by name. Nothing else in
// the API is reachable over HTTP.
//
//   public  the website's reads and guest forms, and the sign-in screens
//   staff   needs a valid staff session; `perm` adds a permission check for
//           reads that don't check one themselves. Actions check their own.
//
// The name is "<module path>#<function>", the same path the admin and the
// website use for their thin wrappers (lib/data/menu#getMenu).

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- each op has its own signature
export type OpFn = (...args: any[]) => unknown;
export type Op = { fn: OpFn; access: "public" | "staff"; perm?: string };

const ops = new Map<string, Op>();

function add(path: string, mod: Record<string, unknown>, names: string[] | "all", access: Op["access"], perm?: string) {
  const list = names === "all" ? Object.keys(mod).filter((k) => typeof mod[k] === "function") : names;
  for (const n of list) {
    const fn = mod[n];
    if (typeof fn !== "function") throw new Error(`registry: ${path}#${n} is not a function`);
    ops.set(`${path}#${n}`, { fn: fn as OpFn, access, perm });
  }
}

const authPublic = ["login", "logout", "setupOwner", "acceptInvite", "resetPassword", "forgotPassword"];

// ---- public: website and guest pages
add("lib/data/site", site, ["getCoffee", "getCoffees", "getOrigin", "getOrigins", "getPost", "getPosts", "getSettings", "getTeam"], "public");
add("lib/data/menu", dataMenu, ["getPublicMenu", "getPublicMenuSettings"], "public");
add("lib/data/locations", dataLocations, ["getTableByCode"], "public");
add("lib/content/brand", brand, ["getBrand"], "public");
add("lib/content/copy", copy, ["getCopyOverrides"], "public");
add("lib/content/media", media, ["getMedia", "getMediaLists"], "public");
add("lib/content/site-name", siteName, ["getSiteName"], "public");
add("lib/content/admin-brand", adminBrand, ["getAdminBrand"], "public");
add("lib/i18n", i18n, ["getBaseDictionary", "getDictionary"], "public");
add("ops/feedback-submit", feedbackSubmit, "all", "public");
add("ops/inquiry-submit", inquirySubmit, "all", "public");
add("ops/newsletter-actions", newsletterActions, "all", "public");
// ---- public: sign-in screens
add("ops/auth-actions", authActions, authPublic, "public");
add("ops/admin-pages", adminPages, ["staffCount", "checkLink"], "public");
add("lib/access/staff", staff, ["currentStaff"], "public");

// ---- staff
add("ops/auth-actions", authActions, Object.keys(authActions).filter((k) => typeof (authActions as Record<string, unknown>)[k] === "function" && !authPublic.includes(k)), "staff");
add("ops/admin-pages", adminPages, ["myRoleIds", "mailInfo"], "staff");
add("ops/access-actions", accessActions, "all", "staff");
add("ops/admin-actions", adminActions, "all", "staff");
add("ops/content-actions", contentActions, "all", "staff");
add("ops/email-actions", emailActions, "all", "staff");
add("ops/menu-actions", menuActions, "all", "staff");
add("ops/location-actions", locationActions, "all", "staff");
add("ops/site-content-actions", siteContentActions, "all", "staff");
add("ops/exports", exportsOps, "all", "staff");
add("lib/access/staff", staff, ["requireStaff"], "staff");
add("lib/access/approvals", approvals, ["myPendingCount", "pendingByTarget", "waitingForMe"], "staff");
add("lib/data/access", dataAccess, ["getRole", "getStaffMember", "listApprovals", "listAudit", "listRoles", "listStaff"], "staff");
add(
  "lib/data/admin-content",
  adminContent,
  ["adminGetCoffee", "adminGetInquiry", "adminGetOrigin", "adminGetPost", "adminGetSettings", "adminGetTeamMember", "adminListCoffees", "adminListInquiries", "adminListOrigins", "adminListPosts", "adminListTeam", "adminOverview"],
  "staff",
);
add("lib/data/email", dataEmail, ["adminGetCampaign", "adminListCampaigns", "adminListSubscribers", "campaignEditorData", "campaignFailures", "emailGroups", "subscriberOverview"], "staff");
add("lib/data/feedback", dataFeedback, ["getDashboardStats", "getFeedback", "listCategories", "listFeedback"], "staff");
add("lib/data/locations", dataLocations, ["listLocations"], "staff");
add("lib/data/menu", dataMenu, ["getStaffMenu", "getMenuSettings", "listMenuOrigins", "listOptionGroups"], "staff", "menu.view");
// checks "Mark items sold out" or "Manage the café menu" itself
add("lib/data/menu", dataMenu, ["getStockBoard"], "staff");
add("lib/data/waiting", waiting, ["waitingChange", "waitingForList"], "staff");
add("lib/email/context", emailContext, ["baseContext"], "staff", "email.view");
add("lib/email/queue", queue, ["sendingProgress"], "staff", "email.view");

export const getOp = (name: string) => ops.get(name);
export const opNames = () => [...ops.keys()].sort();
