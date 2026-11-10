import { cn } from "@eset/ui/utils";

// Small shared pieces of the admin look.

export type Tone = "good" | "warning" | "critical" | "info" | "neutral";

const TONE: Record<Tone, { cls: string; glyph: string }> = {
  good: { cls: "bg-emerald-600/10 text-emerald-800 dark:text-emerald-300", glyph: "●" },
  warning: { cls: "bg-amber-500/15 text-amber-800 dark:text-amber-300", glyph: "▲" },
  critical: { cls: "bg-destructive/10 text-destructive", glyph: "■" },
  info: { cls: "bg-sky-500/10 text-sky-800 dark:text-sky-300", glyph: "◆" },
  neutral: { cls: "bg-muted text-muted-foreground", glyph: "○" },
};

/** Status label with a tinted background and a shape, so colour is never the only signal. */
export function StatusBadge({ tone, children, className }: { tone: Tone; children: React.ReactNode; className?: string }) {
  const t = TONE[tone];
  return (
    <span className={cn("inline-flex items-center gap-1.5 px-1.5 py-0.5 text-[11px] font-medium whitespace-nowrap", t.cls, className)}>
      <span aria-hidden className="text-[8px]">{t.glyph}</span>
      {children}
    </span>
  );
}

/** Inline result message (instead of pop-up toasts). */
export function Notice({ tone = "neutral", children, className }: { tone?: "neutral" | "good" | "critical" | "warning"; children: React.ReactNode; className?: string }) {
  return (
    <div
      role={tone === "critical" ? "alert" : "status"}
      className={cn(
        "px-3 py-2 text-xs",
        tone === "good" && "bg-emerald-600/10 text-emerald-900 dark:text-emerald-200",
        tone === "critical" && "bg-destructive/10 text-destructive",
        tone === "warning" && "bg-amber-500/15 text-amber-900 dark:text-amber-200",
        tone === "neutral" && "bg-secondary text-secondary-foreground",
        className,
      )}
    >
      {children}
    </div>
  );
}

/** A row of figures between two rules: no boxes. */
export function StatStrip({ children, className }: { children: React.ReactNode; className?: string }) {
  return <dl className={cn("grid grid-cols-2 gap-x-8 gap-y-4 border-y py-4 md:grid-cols-4", className)}>{children}</dl>;
}

export function Stat({ label, value, hint, attention }: { label: string; value: React.ReactNode; hint?: React.ReactNode; attention?: boolean }) {
  return (
    <div className="min-w-0">
      <dt className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
        {attention && <span aria-hidden className="size-1.5 rounded-full bg-amber-500" />}
        {label}
      </dt>
      <dd className="mt-1 text-xl font-semibold tabular-nums">{value}</dd>
      {hint && <dd className="mt-0.5 text-[11px] text-muted-foreground">{hint}</dd>}
    </div>
  );
}

export function EmptyState({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="border border-dashed px-4 py-10 text-center text-xs">
      <p className="font-medium">{title}</p>
      {children && <div className="mt-1 text-muted-foreground">{children}</div>}
    </div>
  );
}

export function NoAccess({ permission }: { permission: string }) {
  return (
    <EmptyState title="You don’t have access to this page">
      It needs the “{permission}” permission. Ask an owner if you should have it.
    </EmptyState>
  );
}

/** A titled block on a detail page. */
export function Panel({ title, description, action, children, className }: { title?: string; description?: string; action?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={cn("border bg-card", className)}>
      {(title || action) && (
        <header className="flex items-start justify-between gap-4 border-b px-4 py-3">
          <div>
            {title && <h2 className="text-sm font-semibold">{title}</h2>}
            {description && <p className="mt-0.5 text-[11px] text-muted-foreground">{description}</p>}
          </div>
          {action}
        </header>
      )}
      <div className="p-4">{children}</div>
    </section>
  );
}

export function relTime(d: string | Date) {
  const s = (Date.now() - new Date(d).getTime()) / 1000;
  const f = (n: number, u: string) => `${Math.round(n)} ${u}${Math.round(n) === 1 ? "" : "s"} ago`;
  if (s < 60) return "just now";
  if (s < 3600) return f(s / 60, "minute");
  if (s < 86400) return f(s / 3600, "hour");
  if (s < 86400 * 30) return f(s / 86400, "day");
  return new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

export function inFuture(d: string | Date) {
  const s = (new Date(d).getTime() - Date.now()) / 1000;
  if (s <= 0) return "expired";
  if (s < 3600) return `in ${Math.round(s / 60)} min`;
  if (s < 86400) return `in ${Math.round(s / 3600)} h`;
  return `in ${Math.round(s / 86400)} days`;
}
