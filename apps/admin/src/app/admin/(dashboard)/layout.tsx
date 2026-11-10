import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AdminShell } from "@/components/admin/shell";
import { HeaderSkeleton, TableSkeleton } from "@/components/admin/skeletons";
import { myPendingCount, waitingForMe } from "@/lib/access/approvals";
import { currentStaff } from "@/lib/access/staff";
import { getAdminBrand } from "@/lib/content/admin-brand";
import { getSiteName } from "@/lib/content/site-name";

export async function generateMetadata(): Promise<Metadata> {
  const name = await getSiteName();
  return { title: { default: `${name} admin`, template: `%s · ${name} admin` }, robots: { index: false } };
}

async function Shell({ children }: { children: React.ReactNode }) {
  const staff = await currentStaff();
  if (!staff) redirect("/admin/login");
  // waitingForMe expires stale requests first, so count "mine" after it.
  const [waiting, brand] = await Promise.all([waitingForMe(staff), getAdminBrand()]);
  const mine = await myPendingCount(staff);
  return (
    <AdminShell
      staff={{ name: staff.name, email: staff.email, permissions: staff.permissions, roleNames: staff.roleNames }}
      waiting={waiting}
      mine={mine}
      brand={brand}
    >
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
          <HeaderSkeleton />
          <div className="px-4 py-6 lg:px-8">
            <TableSkeleton rows={6} />
          </div>
        </div>
      }
    >
      <Shell>{children}</Shell>
    </Suspense>
  );
}
