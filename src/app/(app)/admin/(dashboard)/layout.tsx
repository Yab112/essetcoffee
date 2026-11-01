import type { Metadata } from "next";
import { cookies } from "next/headers";
import { Suspense } from "react";
import { AdminShell } from "@/components/admin/shell";
import { SIDEBAR_COOKIE } from "@/lib/admin-nav";

export const metadata: Metadata = { title: { default: "Admin", template: "%s · Eset admin" }, robots: { index: false } };

async function Shell({ children }: { children: React.ReactNode }) {
  const collapsed = (await cookies()).get(SIDEBAR_COOKIE)?.value === "collapsed";
  return <AdminShell initialCollapsed={collapsed}>{children}</AdminShell>;
}

// The shell reads a cookie and the current path, so it streams in behind
// Suspense; the fallback is a static sidebar silhouette.
export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-dvh">
          <div className="hidden w-60 shrink-0 bg-sidebar lg:block" />
          <div className="flex-1" />
        </div>
      }
    >
      <Shell>{children}</Shell>
    </Suspense>
  );
}
