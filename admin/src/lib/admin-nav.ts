// The admin menu. Daily work sits directly in the tab bar; everything else is
// grouped in drop-downs. Each item names the permission it needs, so people
// only see what they can use (the server checks again on every request).

export interface AdminNavItem {
  title: string;
  am: string;
  url: string;
  /** The permission it needs; with a list, any one of them. */
  perm?: string | string[];
  /** Match only the exact path. */
  exact?: boolean;
  hint?: string;
}

export interface AdminNavGroup {
  label: string;
  am: string;
  hint: string;
  items: AdminNavItem[];
}

export const DAILY: AdminNavItem[] = [
  { title: "Overview", am: "አጠቃላይ", url: "/admin", perm: "overview.view", exact: true },
  { title: "Inquiries", am: "ጥያቄዎች", url: "/admin/inquiries", perm: "inquiries.view" },
  { title: "Approvals", am: "ማጽደቂያ", url: "/admin/approvals" },
];

export const GROUPS: AdminNavGroup[] = [
  {
    label: "Website",
    am: "ድረ-ገጽ",
    hint: "Everything visitors see on the website. Changes go live after approval.",
    items: [
      { title: "Coffees", am: "ቡናዎች", url: "/admin/coffees", perm: "content.view", hint: "Lots on the offer list" },
      { title: "Origins", am: "አካባቢዎች", url: "/admin/origins", perm: "content.view", hint: "Growing regions and their data" },
      { title: "Journal", am: "ዜናዎች", url: "/admin/journal", perm: "content.view", hint: "Exhibitions and news" },
      { title: "Team", am: "ቡድን", url: "/admin/team", perm: "content.view", hint: "People on the About page" },
      { title: "Page text", am: "ጽሑፍ", url: "/admin/pages", perm: "content.view", hint: "Every text on every page, in four languages" },
      { title: "Photos", am: "ፎቶዎች", url: "/admin/photos", perm: "content.view", hint: "Hero, section and banner photos" },
      { title: "Brand", am: "መለያ", url: "/admin/brand", perm: "content.view", hint: "Business name and logo" },
      { title: "Settings", am: "ቅንብሮች", url: "/admin/settings", perm: "settings.view", hint: "Contact, offices, social links" },
    ],
  },
  {
    label: "Email",
    am: "ኢሜይል",
    hint: "Newsletter campaigns to buyers and the mailing list.",
    items: [
      { title: "Campaigns", am: "ዘመቻዎች", url: "/admin/email/campaigns", perm: "email.view", hint: "Write, test, approve and send" },
      { title: "Subscribers", am: "ተመዝጋቢዎች", url: "/admin/email/subscribers", perm: "email.view", hint: "The mailing list: import, export, tags" },
    ],
  },
  {
    label: "Guest feedback",
    am: "አስተያየት",
    hint: "The café QR questionnaire, and where guests answer it from.",
    items: [
      { title: "Insights", am: "ትንታኔ", url: "/admin/feedback/insights", perm: "feedback.view" },
      { title: "Responses", am: "ምላሾች", url: "/admin/feedback", perm: "feedback.view", exact: true },
      { title: "Categories", am: "ምድቦች", url: "/admin/categories", perm: "feedback.manage" },
      { title: "Locations", am: "ቦታዎች", url: "/admin/feedback/locations", perm: "feedback.view", hint: "Branches, rooms and tables, each with a QR code" },
      { title: "QR code", am: "QR ኮድ", url: "/admin/feedback/qr", perm: "feedback.view", hint: "One code for the counter, without a table" },
    ],
  },
  {
    label: "Café",
    am: "ካፌ",
    hint: "The café menu guests see from the table QR code.",
    items: [
      { title: "Menu", am: "ሜኑ", url: "/admin/menu", perm: "menu.view", exact: true, hint: "Sections, items, prices, bulk changes" },
      { title: "Sold out", am: "ያለቁ", url: "/admin/menu/stock", perm: ["menu.stock", "menu.manage"], hint: "Switch items sold out or back, from a phone" },
      { title: "Option groups", am: "አማራጮች", url: "/admin/menu/options", perm: "menu.view", hint: "Milk, extra shot, sugar: choices items share" },
      { title: "Menu settings", am: "የሜኑ ቅንብሮች", url: "/admin/menu/settings", perm: "menu.view", hint: "Footer note, daily sold-out reset" },
      { title: "Menu QR code", am: "የሜኑ QR", url: "/admin/menu/qr", perm: "menu.view", hint: "Print for the tables" },
    ],
  },
  {
    label: "Access",
    am: "ፈቃዶች",
    hint: "Who can sign in, what they may do, and the record of it.",
    items: [
      { title: "Staff", am: "ሰራተኞች", url: "/admin/access/staff", perm: "staff.view", hint: "Accounts, invites, roles" },
      { title: "Roles", am: "ሚናዎች", url: "/admin/access/roles", perm: "roles.view", hint: "Bundles of permissions" },
      { title: "Permissions", am: "ፈቃዶች", url: "/admin/access/permissions", perm: "roles.view", hint: "Every permission and who holds it" },
      { title: "Audit log", am: "መዝገብ", url: "/admin/access/audit", perm: "audit.view", hint: "Every sign-in and change" },
    ],
  },
];

/** True when someone with `permissions` may open the item. */
export const navAllowed = (item: Pick<AdminNavItem, "perm">, permissions: string[]) =>
  !item.perm || (Array.isArray(item.perm) ? item.perm.some((p) => permissions.includes(p)) : permissions.includes(item.perm));

export const isActive = (item: Pick<AdminNavItem, "url" | "exact">, path: string) =>
  item.exact ? path === item.url : path === item.url || path.startsWith(`${item.url}/`);
