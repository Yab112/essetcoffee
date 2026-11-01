"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { type ReactNode, useEffect, useState } from "react";
import { ExternalLink, LogOut, Menu, PanelLeftClose, PanelLeftOpen, X } from "lucide-react";
import { BrandLogo, BrandMark } from "@/components/brand";
import { ADMIN_NAV, isActive, SIDEBAR_COOKIE } from "@/lib/admin-nav";
import { cn } from "@/lib/utils";
import { logout } from "@/server/admin-actions";

/** Admin chrome: a dark-green sidebar that collapses to an icon rail (the
 *  choice is kept in a cookie so the server renders the same width), and a
 *  slide-in drawer on phones. */
export function AdminShell({ initialCollapsed, children }: { initialCollapsed: boolean; children: ReactNode }) {
  const [collapsed, setCollapsed] = useState(initialCollapsed);
  const [drawer, setDrawer] = useState(false);
  const path = usePathname();

  // eslint-disable-next-line react-hooks/set-state-in-effect -- close the phone drawer on navigation
  useEffect(() => setDrawer(false), [path]);

  const toggle = () => {
    const next = !collapsed;
    setCollapsed(next);
    document.cookie = `${SIDEBAR_COOKIE}=${next ? "collapsed" : "open"}; path=/; max-age=31536000; samesite=lax`;
  };

  return (
    <div className="flex min-h-dvh">
      <aside
        className={cn(
          "sticky top-0 hidden h-dvh shrink-0 flex-col bg-sidebar py-5 text-sidebar-foreground transition-[width] duration-200 lg:flex",
          collapsed ? "w-[72px] px-3" : "w-60 px-4",
        )}
      >
        <div className={cn("flex items-center pb-8", collapsed ? "flex-col gap-4" : "justify-between ps-1")}>
          <Link href="/admin" aria-label="Eset Coffee admin">
            {collapsed ? <BrandMark className="size-8" /> : <BrandLogo className="h-9" />}
          </Link>
          <button
            type="button"
            onClick={toggle}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="flex size-8 items-center justify-center rounded-full text-white/50 transition-colors hover:bg-white/10 hover:text-white"
          >
            {collapsed ? <PanelLeftOpen className="size-[18px]" /> : <PanelLeftClose className="size-[18px]" />}
            <span className="sr-only">Toggle sidebar</span>
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto">
          <NavLinks collapsed={collapsed} path={path} />
        </div>
        <SidebarFooter collapsed={collapsed} />
      </aside>

      {/* Phone drawer */}
      <div className={cn("fixed inset-0 z-50 lg:hidden", drawer ? "" : "pointer-events-none")}>
        <div
          className={cn("absolute inset-0 bg-black/40 transition-opacity", drawer ? "opacity-100" : "opacity-0")}
          onClick={() => setDrawer(false)}
        />
        <aside
          className={cn(
            "absolute inset-y-0 start-0 flex w-72 flex-col bg-sidebar px-4 py-5 text-sidebar-foreground transition-transform duration-200",
            drawer ? "translate-x-0" : "-translate-x-full rtl:translate-x-full",
          )}
        >
          <div className="flex items-center justify-between pb-8 ps-1">
            <BrandLogo className="h-9" />
            <button type="button" onClick={() => setDrawer(false)} className="flex size-8 items-center justify-center rounded-full text-white/60 hover:bg-white/10">
              <X className="size-[18px]" />
              <span className="sr-only">Close menu</span>
            </button>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto">
            <NavLinks collapsed={false} path={path} />
          </div>
          <SidebarFooter collapsed={false} />
        </aside>
      </div>

      <div className="flex min-w-0 flex-1 flex-col">
        <button
          type="button"
          onClick={() => setDrawer(true)}
          className="fixed start-3 top-3 z-40 flex size-9 items-center justify-center rounded-md border bg-card shadow-sm lg:hidden"
        >
          <Menu className="size-[18px]" />
          <span className="sr-only">Open menu</span>
        </button>
        {children}
      </div>
    </div>
  );
}

function NavLinks({ collapsed, path }: { collapsed: boolean; path: string | null }) {
  return (
    <nav className="flex flex-col gap-6" aria-label="Admin sections">
      {ADMIN_NAV.map((group, gi) => (
        <div key={group.label ?? gi} className="flex flex-col gap-0.5">
          {group.label &&
            (collapsed ? (
              <div className="mx-auto mb-1 h-px w-6 bg-white/15" />
            ) : (
              <p title={group.hint} className="px-3 pb-1 text-[11px] font-semibold tracking-wider text-white/40 uppercase">
                {group.label}
              </p>
            ))}
          {group.items.map((item) => {
            const active = isActive(path, item);
            const Icon = item.icon;
            return (
              <Link
                key={item.url}
                href={item.url}
                title={collapsed ? item.title : undefined}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative flex items-center gap-3 rounded-md py-2 text-[13px] font-medium transition-colors",
                  collapsed ? "justify-center px-0" : "px-3",
                  active ? "bg-white/10 text-white" : "text-white/60 hover:bg-white/5 hover:text-white",
                )}
              >
                {active && <span className="absolute top-1/2 -start-4 h-5 w-1 -translate-y-1/2 rounded-e-full bg-sidebar-primary" />}
                <Icon className="size-[18px] shrink-0" />
                {collapsed ? <span className="sr-only">{item.title}</span> : item.title}
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );
}

function SidebarFooter({ collapsed }: { collapsed: boolean }) {
  const linkCls = cn(
    "flex items-center gap-3 rounded-md py-2 text-[13px] font-medium text-white/60 transition-colors hover:bg-white/5 hover:text-white",
    collapsed ? "justify-center px-0" : "px-3",
  );
  return (
    <div className="flex flex-col gap-0.5 border-t border-white/10 pt-4">
      <a href="/en" target="_blank" rel="noreferrer" className={linkCls} title={collapsed ? "View website" : undefined}>
        <ExternalLink className="size-[18px] shrink-0" />
        {!collapsed && "View website"}
      </a>
      <form action={logout}>
        <button type="submit" className={cn(linkCls, "w-full")} title={collapsed ? "Sign out" : undefined}>
          <LogOut className="size-[18px] shrink-0" />
          {!collapsed && "Sign out"}
        </button>
      </form>
    </div>
  );
}
