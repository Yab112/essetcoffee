import { cn } from "@eset/ui/utils";

// Loading placeholders shaped like the finished admin screens (same gutters,
// rules and row heights), so the page doesn't jump when the data streams in.

export function Bone({ className }: { className?: string }) {
  return <span aria-hidden className={cn("block animate-pulse bg-muted", className)} />;
}

/** Title, Amharic name and description line, with an optional "‹ Back to" link above. */
export function HeaderSkeleton({ back = false, action = false }: { back?: boolean; action?: boolean }) {
  return (
    <div className="px-4 pt-6 lg:px-8" aria-hidden>
      {back && <Bone className="mb-4 h-3 w-28" />}
      <div className="flex items-end gap-4">
        <div className="flex-1 space-y-2">
          <Bone className="h-6 w-56 max-w-full" />
          <Bone className="h-3 w-96 max-w-full" />
        </div>
        {action && <Bone className="h-8 w-28" />}
      </div>
    </div>
  );
}

/** A dense data table: caption line, column heads and hairline rows. */
export function TableSkeleton({ rows = 8, cols = 5, thumb = false, caption = true }: { rows?: number; cols?: number; thumb?: boolean; caption?: boolean }) {
  return (
    <div role="status" aria-label="Loading" className="w-full">
      {caption && <Bone className="mb-4 h-3 w-40" />}
      <div className="flex gap-6 pb-2">
        {Array.from({ length: cols }).map((_, i) => (
          <Bone key={i} className={cn("h-2.5", i === 0 ? "w-1/4" : "flex-1 max-w-24")} />
        ))}
      </div>
      {Array.from({ length: rows }).map((_, r) => (
        <div key={r} className="flex items-center gap-6 border-t py-3">
          <div className="flex w-1/4 items-center gap-3">
            {thumb && <Bone className="size-9 shrink-0" />}
            <div className="flex-1 space-y-1.5">
              <Bone className="h-3 w-4/5" />
              <Bone className="h-2.5 w-1/2" />
            </div>
          </div>
          {Array.from({ length: cols - 1 }).map((_, c) => (
            <Bone key={c} className="h-3 max-w-24 flex-1" />
          ))}
        </div>
      ))}
    </div>
  );
}

/** An editor: titled sections on the left, the sticky "Send for approval" box on the right. */
export function FormSkeleton({ sections = 2, fields = 3 }: { sections?: number; fields?: number }) {
  return (
    <div role="status" aria-label="Loading" className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <div className="min-w-0 space-y-6">
        {Array.from({ length: sections }).map((_, s) => (
          <div key={s} className="border bg-card">
            <div className="border-b px-4 py-3">
              <Bone className="h-3.5 w-32" />
            </div>
            <div className="space-y-5 p-4">
              {Array.from({ length: fields }).map((_, f) => (
                <div key={f} className="space-y-1.5">
                  <Bone className="h-3 w-24" />
                  <Bone className="h-8 w-full" />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
      <div className="h-fit space-y-3 border bg-card p-4">
        <Bone className="h-4 w-full" />
        <Bone className="h-8 w-full" />
        <Bone className="h-3 w-3/4" />
      </div>
    </div>
  );
}

/** Stacked bordered cards (approvals, panels). */
export function CardsSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div role="status" aria-label="Loading" className="space-y-4">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="border bg-card">
          <div className="space-y-2 border-b px-4 py-3">
            <Bone className="h-3.5 w-64 max-w-full" />
            <Bone className="h-2.5 w-96 max-w-full" />
          </div>
          <div className="p-4">
            <Bone className="h-16 w-full" />
          </div>
        </div>
      ))}
    </div>
  );
}

/** A row of figures between two rules. */
export function StatStripSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div aria-hidden className="grid grid-cols-2 gap-x-8 gap-y-4 border-y py-4 md:grid-cols-4">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="space-y-2">
          <Bone className="h-2.5 w-24" />
          <Bone className="h-6 w-12" />
          <Bone className="h-2.5 w-32" />
        </div>
      ))}
    </div>
  );
}
