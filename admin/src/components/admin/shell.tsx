"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { ChevronDown, Menu, X } from "lucide-react";
import { BrandLogo } from "@eset/ui/brand";
import { BrandLogoView, type AdminBrand } from "./brand-view";
import { PermissionsProvider } from "./staff-context";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@eset/ui/dropdown-menu";
import { DAILY, GROUPS, isActive, type AdminNavItem } from "@/lib/admin-nav";
import { cn } from "@eset/ui/utils";
import { logout } from "@/server/auth-actions";
import { SITE_URL } from "@/lib/site-url";

export type ShellStaff = { name: string; email: string; permissions: string[]; roleNames: string[] };

/**
 * Admin chrome: a dark ink band (brand, who is signed in, sign out) over a
 * white tab bar. Daily work is in the bar; the rest is grouped in drop-downs.
 * Items the person can't use are not shown.
 */
export function AdminShell({
  staff,
  waiting,
  mine = 0,
  brand,
  children,
}: {
  staff: ShellStaff;
  waiting: number;
  /** This person's own requests still waiting for someone else. */
  mine?: number;
  /** Logo and business name from the Brand page. Optional so older callers still work. */
  brand?: AdminBrand;
  children: React.ReactNode;
}) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const allowed = (i: AdminNavItem) => !i.perm || staff.permissions.includes(i.perm);
  const daily = DAILY.filter(allowed);
  const groups = GROUPS.map((g) => ({ ...g, items: g.items.filter(allowed) })).filter((g) => g.items.length);

  return (
    <div className="admin-root flex min-h-dvh flex-col bg-background">
      {/* Ink band */}
      <header className="sticky top-0 z-50 bg-[var(--ink)] text-white">
        <div className="flex h-11 items-center gap-3 px-4 text-xs lg:px-6">
          <button type="button" className="relative -ms-1 p-1 lg:hidden" onClick={() => setOpen((v) => !v)} aria-label="Menu" aria-expanded={open}>
            {open ? <X className="size-4" /> : <Menu className="size-4" />}
            {!open && waiting > 0 && <span aria-hidden className="absolute -end-0.5 top-0.5 size-2 rounded-full bg-[var(--sun)]" />}
          </button>
          <Link href="/admin" className="flex min-w-0 items-center gap-3">
            {brand ? <BrandLogoView brand={brand} className="h-7 text-white" /> : <BrandLogo className="h-7 text-white" />}
            <span aria-hidden className="hidden h-4 w-px bg-white/25 sm:block" />
            <span className="hidden truncate font-medium sm:inline">
              {brand?.name ?? "Website"} <span className="font-semibold text-[var(--sun)]">Admin</span>
            </span>
          </Link>
          <div className="ms-auto flex items-center gap-4">
            <a href={SITE_URL} target="_blank" rel="noreferrer" className="hidden text-white/70 hover:text-white sm:inline">
              View website ↗
            </a>
            <Link href="/admin/account" className="hidden max-w-48 truncate hover:underline sm:inline" title={staff.email}>
              {staff.name}
            </Link>
            <form action={logout}>
              <button type="submit" className="text-white/80 hover:text-white">
                Sign out
              </button>
            </form>
          </div>
        </div>
      </header>

      {/* Tab bar */}
      <nav aria-label="Admin" className="sticky top-11 z-40 hidden border-b bg-card lg:block">
        <div className="flex h-11 items-stretch px-6">
          {daily.map((i) => (
            <Tab key={i.url} item={i} active={isActive(i, path)} badge={i.url === "/admin/approvals" ? waiting : 0} />
          ))}
          {groups.length > 0 && <span aria-hidden className="mx-3 my-3 w-px bg-border" />}
          {groups.map((g) => {
            const active = g.items.some((i) => isActive(i, path));
            return (
              <DropdownMenu key={g.label}>
                <DropdownMenuTrigger
                  className={cn(
                    "flex items-center gap-1 border-b-2 px-3 text-xs outline-none",
                    active ? "border-primary font-semibold text-primary" : "border-transparent text-muted-foreground hover:text-foreground",
                  )}
                >
                  {g.label}
                  <ChevronDown className="size-3" />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" className="w-72 p-0">
                  <DropdownMenuLabel className="px-3 pt-3 pb-2 text-[11px] font-normal text-muted-foreground">{g.hint}</DropdownMenuLabel>
                  <DropdownMenuSeparator className="m-0" />
                  {g.items.map((i) => (
                    <DropdownMenuItem key={i.url} asChild className="rounded-none px-3 py-2">
                      <Link href={i.url} className={cn("flex flex-col items-start gap-0", isActive(i, path) && "bg-secondary")}>
                        <span className="text-[13px] font-medium">
                          {i.title} <span className="font-normal text-muted-foreground">· {i.am}</span>
                        </span>
                        {i.hint && <span className="text-[11px] text-muted-foreground">{i.hint}</span>}
                      </Link>
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            );
          })}
          <span className="ms-auto self-center text-[11px] text-muted-foreground" title={staff.roleNames.join(", ")}>
            {staff.roleNames.join(" · ") || "No role"}
          </span>
        </div>
      </nav>

      {/* Phone menu */}
      {open && (
        <nav aria-label="Admin" className="sticky top-11 z-40 max-h-[calc(100dvh-2.75rem)] overflow-y-auto border-b bg-card lg:hidden" onClick={() => setOpen(false)}>
          <ul className="py-2">
            {daily.map((i) => (
              <MobileItem key={i.url} item={i} active={isActive(i, path)} badge={i.url === "/admin/approvals" ? waiting : 0} />
            ))}
          </ul>
          {groups.map((g) => (
            <div key={g.label} className="border-t py-2">
              <p className="px-4 py-1 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">{g.label}</p>
              <ul>
                {g.items.map((i) => (
                  <MobileItem key={i.url} item={i} active={isActive(i, path)} />
                ))}
              </ul>
            </div>
          ))}
          <div className="border-t px-4 py-3 text-xs">
            <Link href="/admin/account" className="font-medium">
              {staff.name}
            </Link>
            <p className="text-muted-foreground">{staff.roleNames.join(" · ")}</p>
          </div>
        </nav>
      )}

      {waiting > 0 && !path.startsWith("/admin/approvals") && (
        <Link
          href="/admin/approvals"
          className="flex items-center gap-2 border-b border-amber-500/30 bg-amber-500/15 px-4 py-2 text-xs text-amber-950 hover:bg-amber-500/20 lg:px-8 dark:text-amber-100"
        >
          <span aria-hidden className="text-[9px]">▲</span>
          <span>
            <strong className="tabular-nums">{waiting}</strong> {waiting === 1 ? "change is" : "changes are"} waiting for your approval. Nothing goes live until
            a second person approves it.
          </span>
          <span className="ms-auto shrink-0 font-semibold underline-offset-2 hover:underline">Review ›</span>
        </Link>
      )}

      {waiting === 0 && mine > 0 && !path.startsWith("/admin/approvals") && (
        <Link
          href="/admin/approvals?box=mine"
          className="flex items-center gap-2 border-b bg-secondary px-4 py-2 text-xs text-secondary-foreground hover:bg-secondary/70 lg:px-8"
        >
          <span aria-hidden className="text-[9px]">◆</span>
          <span>
            <strong className="tabular-nums">{mine}</strong> of your {mine === 1 ? "changes is" : "changes are"} waiting for a second person to approve.
          </span>
          <span className="ms-auto shrink-0 font-semibold underline-offset-2 hover:underline">See {mine === 1 ? "it" : "them"} ›</span>
        </Link>
      )}

      <main id="main" className="flex-1">
        <PermissionsProvider value={staff.permissions}>{children}</PermissionsProvider>
      </main>
    </div>
  );
}

function Tab({ item, active, badge }: { item: AdminNavItem; active: boolean; badge?: number }) {
  return (
    <Link
      href={item.url}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex items-center gap-1.5 border-b-2 px-3 text-xs",
        active ? "border-primary font-semibold text-primary" : "border-transparent text-muted-foreground hover:text-foreground",
      )}
    >
      {item.title}
      {!!badge && <span className="rounded-full bg-primary px-1.5 text-[10px] leading-4 font-semibold text-primary-foreground tabular-nums">{badge}</span>}
    </Link>
  );
}

function MobileItem({ item, active, badge }: { item: AdminNavItem; active: boolean; badge?: number }) {
  return (
    <li>
      <Link href={item.url} className={cn("flex items-center justify-between px-4 py-2 text-sm", active && "bg-secondary font-semibold text-primary")}>
        <span>
          {item.title} <span className="text-xs font-normal text-muted-foreground">· {item.am}</span>
        </span>
        {!!badge && <span className="rounded-full bg-primary px-1.5 text-[10px] leading-4 font-semibold text-primary-foreground">{badge}</span>}
      </Link>
    </li>
  );
}
