import type { Metadata } from "next";
import { AppSidebar } from "@/components/admin/app-sidebar";
import { BUSINESS_NAME } from "@/components/brand";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";

export const metadata: Metadata = { title: "Admin" };

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <SidebarProvider>
      <AppSidebar businessName={BUSINESS_NAME} />
      <SidebarInset className="min-w-0">{children}</SidebarInset>
    </SidebarProvider>
  );
}
