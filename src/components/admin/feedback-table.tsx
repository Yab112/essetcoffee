"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MessageSquareOff } from "lucide-react";
import type { Feedback } from "@/lib/db/entities";
import { Checkbox } from "@/components/ui/checkbox";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { CategoryBadge, formatDate, ScorePill, SentimentDot, StatusBadge } from "./badges";
import { BulkBar, RowMenu, StarButton, type Cat } from "./feedback-actions";

function Excerpt({ f }: { f: Feedback }) {
  const text = f.improvements || f.liked;
  if (!text) return <span className="text-muted-foreground italic">Ratings only</span>;
  return <span className="line-clamp-2">{text}</span>;
}

export function FeedbackTable({ rows, categories }: { rows: Feedback[]; categories: Cat[] }) {
  const router = useRouter();
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const visibleSelected = rows.filter((r) => selected.has(r.id)).map((r) => r.id);
  const allOn = rows.length > 0 && visibleSelected.length === rows.length;

  const toggle = (id: string) =>
    setSelected((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  if (rows.length === 0) {
    return (
      <div className="flex flex-col items-center rounded-2xl border border-dashed px-6 py-16 text-center">
        <MessageSquareOff className="mb-3 size-8 text-muted-foreground" />
        <p className="font-medium">No feedback matches these filters</p>
        <p className="mt-1 text-sm text-muted-foreground">Try clearing the search or picking another status.</p>
      </div>
    );
  }

  return (
    <>
      {/* Desktop */}
      <div className="hidden overflow-hidden rounded-xl border bg-card md:block">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/40 hover:bg-muted/40">
              <TableHead className="w-10 pl-4">
                <Checkbox
                  checked={allOn ? true : visibleSelected.length ? "indeterminate" : false}
                  onCheckedChange={(v) => setSelected(v ? new Set(rows.map((r) => r.id)) : new Set())}
                  aria-label="Select all"
                />
              </TableHead>
              <TableHead className="w-20">Score</TableHead>
              <TableHead>Comment</TableHead>
              <TableHead className="w-36">Category</TableHead>
              <TableHead className="w-28">Status</TableHead>
              <TableHead className="w-32">Submitted</TableHead>
              <TableHead className="w-20" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((f) => (
              <TableRow
                key={f.id}
                data-state={selected.has(f.id) ? "selected" : undefined}
                className={cn("cursor-pointer", f.status === "new" && "font-medium")}
                onClick={() => router.push(`/admin/feedback/${f.id}`)}
              >
                <TableCell className="pl-4" onClick={(e) => e.stopPropagation()}>
                  <Checkbox checked={selected.has(f.id)} onCheckedChange={() => toggle(f.id)} aria-label="Select row" />
                </TableCell>
                <TableCell>
                  <div className="flex flex-col gap-1">
                    <ScorePill score={f.averageScore} />
                    <SentimentDot sentiment={f.sentiment} className="text-muted-foreground" />
                  </div>
                </TableCell>
                <TableCell className="max-w-0 whitespace-normal">
                  <div className="text-sm">
                    <Excerpt f={f} />
                  </div>
                  <p className="mt-0.5 truncate text-xs font-normal text-muted-foreground">
                    {f.guestName || "Anonymous"}
                    {f.contact ? ` · ${f.contact}` : ""}
                  </p>
                </TableCell>
                <TableCell>
                  <CategoryBadge category={f.category} />
                </TableCell>
                <TableCell>
                  <StatusBadge status={f.status} />
                </TableCell>
                <TableCell className="text-xs font-normal text-muted-foreground">{formatDate(f.createdAt, true)}</TableCell>
                <TableCell className="pr-3" onClick={(e) => e.stopPropagation()}>
                  <div className="flex justify-end">
                    <StarButton id={f.id} starred={f.starred} />
                    <RowMenu id={f.id} categories={categories} />
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* Mobile */}
      <ul className="space-y-2 md:hidden">
        {rows.map((f) => (
          <li
            key={f.id}
            className={cn(
              "rounded-xl border bg-card transition-colors",
              selected.has(f.id) && "border-primary/40 bg-primary/5",
            )}
          >
            <div className="flex items-start gap-3 p-3">
              <Checkbox
                className="mt-1"
                checked={selected.has(f.id)}
                onCheckedChange={() => toggle(f.id)}
                aria-label="Select"
              />
              <Link href={`/admin/feedback/${f.id}`} className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <ScorePill score={f.averageScore} />
                  <StatusBadge status={f.status} />
                </div>
                <div className="mt-1.5 text-sm">
                  <Excerpt f={f} />
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  <span>{f.guestName || "Anonymous"}</span>
                  <span>·</span>
                  <span>{formatDate(f.createdAt)}</span>
                  {f.category && <CategoryBadge category={f.category} />}
                </div>
              </Link>
              <div className="-mt-1 -mr-1 flex flex-col items-center">
                <StarButton id={f.id} starred={f.starred} />
                <RowMenu id={f.id} categories={categories} />
              </div>
            </div>
          </li>
        ))}
      </ul>

      <BulkBar ids={visibleSelected} categories={categories} onClear={() => setSelected(new Set())} />
    </>
  );
}
