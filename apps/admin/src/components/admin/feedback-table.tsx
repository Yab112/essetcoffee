"use client";

import { useCallback, useOptimistic, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Feedback } from "@eset/shared/types/feedback";
import { tableName } from "@eset/shared/locations";
import { labelFor, VISIT_OPTIONS } from "@eset/shared/questions";
import { Checkbox } from "@/components/ui/checkbox";
import { cn } from "@/lib/utils";
import { CategoryBadge, formatDate, ScorePill, SentimentDot, StatusBadge } from "./badges";
import { BulkBar, FeedbackOptimistic, RowMenu, StarButton, type Cat } from "./feedback-actions";
import type { FeedbackPatch } from "@/server/admin-actions";
import { EmptyState } from "./kit";

function Excerpt({ f }: { f: Feedback }) {
  const text = f.improvements || f.liked;
  if (!text) return <span className="text-muted-foreground italic">Ratings only</span>;
  return <span className="line-clamp-2">{text}</span>;
}

/** Current names; the names the response kept when the place was deleted since. */
function place(f: Feedback) {
  const table = f.table?.label ?? f.tableLabel;
  return {
    branch: f.branch?.name ?? f.branchName,
    area: f.area?.name ?? f.areaName,
    table: table ? tableName(table, null) : null,
    visit: f.visitType ? labelFor(VISIT_OPTIONS, f.visitType) : null,
  };
}

function Cell({ value, gone }: { value: string | null; gone?: boolean }) {
  if (!value) return <span className="text-muted-foreground">—</span>;
  return (
    <span className={cn("block max-w-32 truncate font-normal", gone && "text-muted-foreground italic")} title={gone ? `${value} (deleted since)` : value}>
      {value}
    </span>
  );
}

export function FeedbackTable({ rows: serverRows, categories }: { rows: Feedback[]; categories: Cat[] }) {
  const router = useRouter();
  // Star, status, category and delete show at once; the server refresh then confirms.
  const [rows, applyOptimistic] = useOptimistic(serverRows, (cur, a: { ids: string[]; change: FeedbackPatch | "delete" }) => {
    if (a.change === "delete") return cur.filter((r) => !a.ids.includes(r.id));
    const { categoryId, ...rest } = a.change;
    const extra = categoryId !== undefined ? { categoryId, category: categories.find((c) => c.id === categoryId) ?? null } : {};
    return cur.map((r) => (a.ids.includes(r.id) ? ({ ...r, ...rest, ...extra } as Feedback) : r));
  });
  const apply = useCallback((ids: string[], change: FeedbackPatch | "delete") => applyOptimistic({ ids, change }), [applyOptimistic]);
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
    return <EmptyState title="No feedback matches these filters">Try clearing the search or picking another status.</EmptyState>;
  }

  return (
    <FeedbackOptimistic.Provider value={apply}>
      {/* Desktop */}
      {/* Desktop; scrolls sideways when the screen is narrower than the columns. */}
      <div className="hidden overflow-x-auto md:block">
        <table className="admin-table min-w-[60rem]">
          <thead>
            <tr>
              <th className="w-8">
                <Checkbox
                  checked={allOn ? true : visibleSelected.length ? "indeterminate" : false}
                  onCheckedChange={(v) => setSelected(v ? new Set(rows.map((r) => r.id)) : new Set())}
                  aria-label="Select all"
                />
              </th>
              <th className="w-20">Score</th>
              <th>Comment</th>
              <th>Branch</th>
              <th>Room</th>
              <th>Table</th>
              <th>Visit type</th>
              <th className="w-36">Category</th>
              <th className="w-28">Status</th>
              <th className="w-36">Submitted</th>
              <th className="w-20" />
            </tr>
          </thead>
          <tbody>
            {rows.map((f) => {
              const p = place(f);
              return (
              <tr
                key={f.id}
                className={cn("cursor-pointer", selected.has(f.id) && "bg-secondary", f.status === "new" && "font-medium")}
                onClick={() => router.push(`/admin/feedback/${f.id}`)}
              >
                <td onClick={(e) => e.stopPropagation()}>
                  <Checkbox checked={selected.has(f.id)} onCheckedChange={() => toggle(f.id)} aria-label="Select row" />
                </td>
                <td>
                  <div className="flex flex-col gap-1">
                    <ScorePill score={f.averageScore} />
                    <SentimentDot sentiment={f.sentiment} className="font-normal text-muted-foreground" />
                  </div>
                </td>
                <td className="max-w-0 min-w-56">
                  <Link href={`/admin/feedback/${f.id}`} className="block hover:underline" onClick={(e) => e.stopPropagation()}>
                    <Excerpt f={f} />
                  </Link>
                  <p className="mt-0.5 truncate text-[11px] font-normal text-muted-foreground">
                    {f.guestName || "Anonymous"}
                    {f.contact ? ` · ${f.contact}` : ""}
                  </p>
                </td>
                <td>
                  <Cell value={p.branch} gone={!f.branch && !!f.branchName} />
                </td>
                <td>
                  <Cell value={p.area} gone={!f.area && !!f.areaName} />
                </td>
                <td>
                  <Cell value={p.table} gone={!f.table && !!f.tableLabel} />
                </td>
                <td>
                  <Cell value={p.visit} />
                </td>
                <td>
                  <CategoryBadge category={f.category} />
                </td>
                <td>
                  <StatusBadge status={f.status} />
                </td>
                <td className="text-xs font-normal whitespace-nowrap text-muted-foreground">{formatDate(f.createdAt, true)}</td>
                <td onClick={(e) => e.stopPropagation()}>
                  <div className="-my-1 flex justify-end">
                    <StarButton id={f.id} starred={f.starred} />
                    <RowMenu id={f.id} categories={categories} />
                  </div>
                </td>
              </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Mobile */}
      <ul className="border-t md:hidden">
        {rows.map((f) => {
          const p = place(f);
          const where = [p.table, p.area, p.branch].filter(Boolean).join(" · ");
          return (
          <li key={f.id} className={cn("border-b", selected.has(f.id) && "bg-secondary")}>
            <div className="flex items-start gap-3 py-3">
              <Checkbox className="mt-1" checked={selected.has(f.id)} onCheckedChange={() => toggle(f.id)} aria-label="Select" />
              <Link href={`/admin/feedback/${f.id}`} className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <ScorePill score={f.averageScore} />
                  <StatusBadge status={f.status} />
                </div>
                <div className="mt-1.5">
                  <Excerpt f={f} />
                </div>
                {(where || p.visit) && (
                  <p className="mt-1.5 text-[11px]">
                    {where}
                    {where && p.visit && <span className="text-muted-foreground"> · </span>}
                    {p.visit && <span className="text-muted-foreground">{p.visit}</span>}
                  </p>
                )}
                <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
                  <span>{f.guestName || "Anonymous"}</span>
                  <span>·</span>
                  <span>{formatDate(f.createdAt)}</span>
                  {f.category && <CategoryBadge category={f.category} />}
                </div>
              </Link>
              <div className="-mt-1 flex flex-col items-center">
                <StarButton id={f.id} starred={f.starred} />
                <RowMenu id={f.id} categories={categories} />
              </div>
            </div>
          </li>
          );
        })}
      </ul>

      <BulkBar ids={visibleSelected} categories={categories} onClear={() => setSelected(new Set())} />
    </FeedbackOptimistic.Provider>
  );
}
