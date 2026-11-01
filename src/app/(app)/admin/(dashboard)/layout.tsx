import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AdminShell } from "@/components/admin/shell";
import { waitingForMe } from "@/lib/access/approvals";
import { currentStaff } from "@/lib/access/staff";

export const metadata: Metadata = { title: { default: "Admin", template: "%s · Eset admin" }, robots: { index: false } };

async function Shell({ children }: { children: React.ReactNode }) {
  const staff = await currentStaff();
  if (!staff) redirect("/admin/login");
  const waiting = await waitingForMe(staff);
  return (
    <AdminShell staff={{ name: staff.name, email: staff.email, permissions: staff.permissions, roleNames: staff.roleNames }} waiting={waiting}>
      {children}
    </AdminShell>
  );
}

// Who is signed in comes from the session cookie and the database, so the
// shell streams in behind Suspense; the fallback is the empty chrome.
export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <Suspense
      fallback={
        <div className="admin-root min-h-dvh bg-background">
          <div className="h-11 bg-[var(--ink)]" />
          <div className="hidden h-11 border-b bg-card lg:block" />
        </div>
      }
    >
      <Shell>{children}</Shell>
    </Suspense>
  );
}
