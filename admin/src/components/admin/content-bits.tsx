import Link from "next/link";
import { DAILY, GROUPS } from "@/lib/admin-nav";
import type { RowWaiting } from "@/lib/data/waiting";
import { cn } from "@eset/ui/utils";
import { EmptyState, Notice, StatusBadge } from "./kit";

const NAV = [...DAILY, ...GROUPS.flatMap((g) => g.items)];

/** The Amharic name of an admin page, from the nav. */
export const amFor = (url: string) => NAV.find((i) => i.url === url)?.am;

/** Square thumbnail; an empty hatched square when there is no photo. */
export function Thumb({ src, className = "size-9" }: { src?: string | null; className?: string }) {
  if (!src) return <span aria-hidden className={cn("block shrink-0 border border-dashed bg-muted", className)} />;
  return (
    // eslint-disable-next-line @next/next/no-img-element -- tiny admin thumbnail
    <img
      src={src.replace("/image/upload/", "/image/upload/f_auto,q_auto,c_fill,w_96,h_96/")}
      alt=""
      className={cn("shrink-0 border object-cover", className)}
      loading="lazy"
    />
  );
}

export function EmptyCard({ title, body, href, cta }: { title: string; body: string; href: string; cta: string }) {
  return (
    <EmptyState title={title}>
      <p>{body}</p>
      <Link href={href} className="mt-3 inline-block font-semibold text-primary hover:underline">
        {cta} ›
      </Link>
    </EmptyState>
  );
}

export function PublishedDot({ on }: { on: boolean }) {
  return <StatusBadge tone={on ? "good" : "neutral"}>{on ? "Published" : "Hidden"}</StatusBadge>;
}

/** On a list row: a change to this item is waiting for approval. */
export function WaitingBadge({ kind }: { kind?: RowWaiting }) {
  if (!kind) return null;
  return <StatusBadge tone="warning">{kind === "delete" ? "Deletion waiting" : "Change waiting"}</StatusBadge>;
}

/** Above a list: new items asked for but not yet approved. */
export function WaitingNewNotice({ count, what }: { count: number; what: [string, string] }) {
  if (count === 0) return null;
  return (
    <Notice tone="warning" className="mb-4">
      {count} new {count === 1 ? what[0] : what[1]} {count === 1 ? "is" : "are"} waiting for approval and will appear here once approved.{" "}
      <Link href="/admin/approvals" className="font-semibold underline">
        Approvals
      </Link>
    </Notice>
  );
}

/** A line of counts and links above a table. */
export function TableCaption({ children }: { children: React.ReactNode }) {
  return <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">{children}</div>;
}
