// Every permission in the Eset admin, grouped by area. Fixed in code: roles
// are made from these, and each server read or action checks one of them.
// Shared by server and client (labels, pickers, menu filtering).

export type Risk = "low" | "medium" | "high" | "critical";

export type PermissionDef = { key: string; area: string; label: string; description: string; risk: Risk };

export const AREAS: { key: string; label: string; am: string }[] = [
  { key: "dashboard", label: "Dashboard", am: "ዳሽቦርድ" },
  { key: "buyers", label: "Buyers", am: "ገዢዎች" },
  { key: "website", label: "Website", am: "ድረ-ገጽ" },
  { key: "email", label: "Email", am: "ኢሜይል" },
  { key: "feedback", label: "Guest feedback", am: "የእንግዶች አስተያየት" },
  { key: "cafe", label: "Café", am: "ካፌ" },
  { key: "settings", label: "Settings", am: "ቅንብሮች" },
  { key: "people", label: "People", am: "ሰራተኞች" },
  { key: "control", label: "Control", am: "ቁጥጥር" },
];

export const PERMISSIONS: PermissionDef[] = [
  { key: "overview.view", area: "dashboard", label: "See the overview", description: "Figures and recent activity on the dashboard.", risk: "low" },

  { key: "inquiries.view", area: "buyers", label: "See buyer requests", description: "Sample, offer and contact requests with buyer details.", risk: "medium" },
  { key: "inquiries.manage", area: "buyers", label: "Work on buyer requests", description: "Change status, star, add notes.", risk: "medium" },
  { key: "inquiries.export", area: "buyers", label: "Export buyer requests", description: "Download buyer contact details as a file.", risk: "high" },
  { key: "inquiries.delete", area: "buyers", label: "Delete buyer requests", description: "Remove a request for good.", risk: "high" },

  { key: "content.view", area: "website", label: "See website content", description: "Coffees, regions, journal, team, in the admin.", risk: "low" },
  { key: "content.edit", area: "website", label: "Propose website changes", description: "Create and edit content. Changes go live only after approval.", risk: "medium" },
  { key: "content.publish", area: "website", label: "Approve website changes", description: "Review and approve changes others propose to the public website.", risk: "high" },

  { key: "email.view", area: "email", label: "See email marketing", description: "Subscribers, campaigns and their results.", risk: "medium" },
  { key: "email.manage", area: "email", label: "Manage subscribers", description: "Add, import, tag, unsubscribe and delete subscribers.", risk: "medium" },
  { key: "email.export", area: "email", label: "Export subscribers", description: "Download the mailing list as a file.", risk: "high" },
  { key: "email.write", area: "email", label: "Write campaigns", description: "Create and edit campaign drafts and send test emails to yourself.", risk: "medium" },
  { key: "email.send", area: "email", label: "Send campaigns", description: "Ask to send a campaign to the list, and approve others’ requests. Sending needs a second person when one is available.", risk: "critical" },

  { key: "feedback.view", area: "feedback", label: "See guest feedback", description: "Responses, insights, locations and the QR codes.", risk: "low" },
  { key: "feedback.manage", area: "feedback", label: "Manage guest feedback", description: "Mark responses, edit categories and locations, export.", risk: "medium" },

  { key: "menu.view", area: "cafe", label: "See the café menu", description: "Menu sections, items, prices and the menu QR code.", risk: "low" },
  { key: "menu.stock", area: "cafe", label: "Mark items sold out", description: "Switch items between sold out and available on the Sold out board. Nothing else.", risk: "low" },
  { key: "menu.manage", area: "cafe", label: "Manage the café menu", description: "Add and edit items, prices, photos, option groups and menu settings, mark items sold out. Changes show on the guest menu at once.", risk: "medium" },

  { key: "settings.view", area: "settings", label: "See settings", description: "Contact details, offices, social links, company facts.", risk: "low" },
  { key: "settings.edit", area: "settings", label: "Propose settings changes", description: "Edit settings. Changes go live only after approval.", risk: "high" },

  { key: "staff.view", area: "people", label: "See staff", description: "Who has admin access and their roles.", risk: "medium" },
  { key: "staff.manage", area: "people", label: "Manage staff", description: "Invite, change roles, disable, reset passwords. Needs approval.", risk: "critical" },
  { key: "roles.view", area: "people", label: "See roles", description: "Roles and the permissions in each.", risk: "low" },
  { key: "roles.manage", area: "people", label: "Manage roles", description: "Create roles and change their permissions. Needs approval.", risk: "critical" },

  { key: "approvals.decide", area: "control", label: "Decide approvals", description: "Approve or reject requests made by others, within your own permissions.", risk: "critical" },
  { key: "audit.view", area: "control", label: "See the audit log", description: "Every sign-in and change, with who, when and from where.", risk: "medium" },
];

export const PERMISSION_KEYS = PERMISSIONS.map((p) => p.key);
export const permissionDef = (key: string) => PERMISSIONS.find((p) => p.key === key);

const VIEW_KEYS = PERMISSION_KEYS.filter((k) => k.endsWith(".view") && k !== "staff.view" && k !== "audit.view");

/** Built-in roles: their permissions always come from here and cannot be edited. */
export const BUILTIN_ROLES: { key: string; name: string; description: string; permissions: string[] }[] = [
  {
    key: "owner",
    name: "Owner",
    description: "Full access, including staff and roles. There must always be at least one active owner.",
    permissions: PERMISSION_KEYS,
  },
  {
    key: "manager",
    name: "Manager",
    description: "Runs the business day to day and approves website and settings changes.",
    permissions: [
      "overview.view",
      "inquiries.view",
      "inquiries.manage",
      "inquiries.export",
      "inquiries.delete",
      "content.view",
      "content.edit",
      "content.publish",
      "email.view",
      "email.manage",
      "email.export",
      "email.write",
      "email.send",
      "feedback.view",
      "feedback.manage",
      "menu.view",
      "menu.stock",
      "menu.manage",
      "settings.view",
      "settings.edit",
      "staff.view",
      "roles.view",
      "approvals.decide",
      "audit.view",
    ],
  },
  {
    key: "content_editor",
    name: "Content editor",
    description: "Prepares coffees, regions, journal posts and team pages. Someone else approves before they go live.",
    permissions: ["overview.view", "content.view", "content.edit", "settings.view"],
  },
  {
    key: "sales",
    name: "Sales",
    description: "Handles buyer requests: replies, samples, follow-up.",
    permissions: ["overview.view", "inquiries.view", "inquiries.manage", "content.view", "email.view", "email.write"],
  },
  {
    key: "feedback_staff",
    name: "Feedback staff",
    description: "Café staff: reads and manages guest feedback from the café QR code, and keeps the café menu up to date.",
    permissions: ["overview.view", "feedback.view", "feedback.manage", "menu.view", "menu.stock", "menu.manage"],
  },
  {
    key: "viewer",
    name: "Viewer",
    description: "Can look at everything except staff and the audit log. Cannot change anything.",
    permissions: VIEW_KEYS,
  },
];

export const builtinRole = (key: string | null) => (key ? BUILTIN_ROLES.find((r) => r.key === key) : undefined);
