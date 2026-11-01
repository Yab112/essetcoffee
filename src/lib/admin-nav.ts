import {
  BookOpen,
  Coffee,
  Inbox,
  LayoutDashboard,
  type LucideIcon,
  MapPinned,
  MessageSquareText,
  PieChart,
  QrCode,
  Settings,
  Tags,
  Users,
} from "lucide-react";

export interface AdminNavItem {
  title: string;
  url: string;
  icon: LucideIcon;
  /** Match only the exact path (for /admin). */
  exact?: boolean;
}

export interface AdminNavGroup {
  label?: string;
  hint?: string;
  items: AdminNavItem[];
}

export const SIDEBAR_COOKIE = "eset_admin_sidebar";

export const ADMIN_NAV: AdminNavGroup[] = [
  { items: [{ title: "Overview", url: "/admin", icon: LayoutDashboard, exact: true }] },
  {
    label: "Buyers",
    hint: "Sample, quote and contact requests from the website",
    items: [{ title: "Inquiries", url: "/admin/inquiries", icon: Inbox }],
  },
  {
    label: "Website",
    hint: "Everything visitors see on esetcoffee.com",
    items: [
      { title: "Coffees", url: "/admin/coffees", icon: Coffee },
      { title: "Origins", url: "/admin/origins", icon: MapPinned },
      { title: "Journal", url: "/admin/journal", icon: BookOpen },
      { title: "Team", url: "/admin/team", icon: Users },
      { title: "Settings", url: "/admin/settings", icon: Settings },
    ],
  },
  {
    label: "Guest feedback",
    hint: "The QR questionnaire for café guests",
    items: [
      { title: "Insights", url: "/admin/feedback/insights", icon: PieChart },
      { title: "Responses", url: "/admin/feedback", icon: MessageSquareText, exact: true },
      { title: "Categories", url: "/admin/categories", icon: Tags },
      { title: "QR code", url: "/admin/feedback/qr", icon: QrCode },
    ],
  },
];

export function isActive(path: string | null, item: AdminNavItem) {
  if (!path) return false;
  if (item.exact) return path === item.url;
  return path === item.url || path.startsWith(`${item.url}/`);
}
