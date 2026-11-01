import Link from "next/link";

/**
 * Top of every admin page: optional "back" link and trail, a title with its
 * Amharic name, one line saying what the page is for, and actions on the right.
 */
export function PageHeader({
  title,
  am,
  description,
  crumbs,
  children,
}: {
  title: string;
  am?: string;
  description?: string;
  crumbs?: { label: string; href: string }[];
  children?: React.ReactNode;
}) {
  const back = crumbs?.at(-1);
  return (
    <header className="px-4 pt-6 lg:px-8">
      {back && (
        <nav aria-label="Breadcrumb" className="mb-3 flex flex-wrap items-center gap-1.5 text-xs">
          <Link href={back.href} className="font-semibold text-primary hover:underline">
            ‹ Back to {back.label}
          </Link>
          {crumbs!.length > 1 && (
            <span className="text-muted-foreground">
              {crumbs!.map((c) => (
                <span key={c.href}>
                  {" "}
                  · <Link href={c.href} className="hover:text-foreground">{c.label}</Link>
                </span>
              ))}
            </span>
          )}
        </nav>
      )}
      <div className="flex flex-wrap items-end gap-4">
        <div className="min-w-0 flex-1">
          <h1 className="text-xl font-semibold tracking-tight">
            {title}
            {am && <span className="font-normal text-muted-foreground"> · {am}</span>}
          </h1>
          {description && <p className="mt-1 max-w-2xl text-xs text-muted-foreground">{description}</p>}
        </div>
        {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
      </div>
    </header>
  );
}

/** Page content: full width with consistent gutters. */
export function PageBody({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`px-4 py-6 lg:px-8 ${className}`}>{children}</div>;
}
