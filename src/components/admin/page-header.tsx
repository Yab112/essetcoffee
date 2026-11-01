import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";

/** Top of every admin page: breadcrumb, title, optional description and actions. */
export function PageHeader({
  title,
  description,
  crumbs,
  children,
}: {
  title: string;
  description?: string;
  crumbs?: { label: string; href: string }[];
  children?: React.ReactNode;
}) {
  return (
    <header className="border-b bg-card">
      <div className="mx-auto flex w-full max-w-7xl flex-wrap items-end gap-4 px-4 pt-16 pb-5 sm:px-6 lg:px-8 lg:pt-7">
        <div className="min-w-0 flex-1">
          {crumbs && crumbs.length > 0 && (
            <nav className="mb-2 flex items-center gap-1 text-xs text-muted-foreground" aria-label="Breadcrumb">
              {crumbs.map((c) => (
                <span key={c.href} className="flex items-center gap-1">
                  <Link href={c.href} className="hover:text-foreground">
                    {c.label}
                  </Link>
                  <ChevronRight className="size-3" />
                </span>
              ))}
            </nav>
          )}
          <h1 className="truncate text-xl font-bold tracking-tight sm:text-2xl">{title}</h1>
          {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
        </div>
        <div className="flex items-center gap-2">
          {children}
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}

/** Centered page body with consistent gutters. */
export function PageBody({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8 ${className}`}>{children}</div>;
}
