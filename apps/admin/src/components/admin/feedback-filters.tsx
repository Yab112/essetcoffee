"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Search, SlidersHorizontal, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectSeparator, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { FEEDBACK_STATUSES, STATUS_LABELS } from "@eset/shared/feedback-status";
import { feedbackQuery, hasFeedbackFilters } from "@eset/shared/filters";
import { tableName } from "@eset/shared/locations";
import { labelFor, VISIT_OPTIONS } from "@eset/shared/questions";
import type { FeedbackFilters } from "@/lib/data/feedback";

type Cat = { id: string; name: string; color: string };

/** Branches → rooms → tables for the filter lists (names and response counts only). */
export type PlaceOptions = {
  id: string;
  name: string;
  responses: number;
  areas: { id: string; name: string; responses: number; tables: { id: string; label: string; responses: number }[] }[];
}[];

const SCORE_PRESETS = [
  { value: "1-2", label: "1–2 (low)", smin: undefined, smax: 2 },
  { value: "3-3", label: "3 (middle)", smin: 3, smax: 3 },
  { value: "4-5", label: "4–5 (high)", smin: 4, smax: undefined },
] as const;

const scoreValue = (f: FeedbackFilters) => (f.smin || f.smax ? `${f.smin ?? 1}-${f.smax ?? 5}` : "all");
const scoreLabel = (f: FeedbackFilters) => (f.smin === f.smax && f.smin ? `${f.smin}` : `${f.smin ?? 1}–${f.smax ?? 5}`);
const day = (d: string) => new Date(`${d}T00:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

type Patch = Partial<Omit<FeedbackFilters, "page">>;

export function FeedbackFiltersBar({
  filters,
  categories,
  places,
  total,
  inTab,
}: {
  filters: FeedbackFilters;
  categories: Cat[];
  places: PlaceOptions;
  total: number;
  inTab: number;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [q, setQ] = useState(filters.q ?? "");
  const narrowed = hasFeedbackFilters(filters);
  // Phones: the filter fields fold away; open when any is set.
  const [open, setOpen] = useState(narrowed);

  function go(next: Patch) {
    const qs = feedbackQuery(next);
    startTransition(() => router.push(`/admin/feedback${qs ? `?${qs}` : ""}`, { scroll: false }));
  }

  /** Change some filters; the page always goes back to 1. */
  function apply(patch: Patch) {
    const { page: _page, ...current } = filters;
    void _page;
    go({ ...current, ...patch });
  }

  // Debounced search
  useEffect(() => {
    if (q === (filters.q ?? "")) return;
    const id = setTimeout(() => apply({ q: q.trim() || undefined }), 350);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  const branch = places.find((b) => b.id === filters.branch);
  const allAreas = places.flatMap((b) => b.areas.map((a) => ({ ...a, branchId: b.id, branchName: b.name })));
  const area = allAreas.find((a) => a.id === filters.area);
  const allTables = allAreas.flatMap((a) => a.tables.map((t) => ({ ...t, areaId: a.id, areaName: a.name, branchId: a.branchId, branchName: a.branchName })));
  const table = allTables.find((t) => t.id === filters.table);
  const noPlace = filters.branch === "none";

  // Rooms of the chosen branch; tables of the chosen room, or of the chosen branch.
  const areaChoices = branch ? allAreas.filter((a) => a.branchId === branch.id) : allAreas;
  const tableChoices = area ? allTables.filter((t) => t.areaId === area.id) : branch ? allTables.filter((t) => t.branchId === branch.id) : allTables;

  const chips: { key: string; label: string; clear: Patch }[] = [];
  if (filters.q) chips.push({ key: "q", label: `“${filters.q}”`, clear: { q: undefined } });
  if (noPlace) chips.push({ key: "branch", label: "No table code", clear: { branch: undefined } });
  if (branch) chips.push({ key: "branch", label: `Branch: ${branch.name}`, clear: { branch: undefined, area: undefined, table: undefined } });
  if (area) chips.push({ key: "area", label: `Room: ${area.name}`, clear: { area: undefined, table: undefined } });
  if (table) chips.push({ key: "table", label: tableName(table.label, null), clear: { table: undefined } });
  if (filters.visit) chips.push({ key: "visit", label: filters.visit === "none" ? "Visit type not given" : labelFor(VISIT_OPTIONS, filters.visit), clear: { visit: undefined } });
  if (filters.category)
    chips.push({ key: "category", label: filters.category === "none" ? "Uncategorized" : `Category: ${categories.find((c) => c.id === filters.category)?.name ?? "deleted"}`, clear: { category: undefined } });
  if (filters.sentiment) chips.push({ key: "sentiment", label: `${filters.sentiment[0].toUpperCase()}${filters.sentiment.slice(1)}`, clear: { sentiment: undefined } });
  if (filters.smin || filters.smax) chips.push({ key: "score", label: `Score ${scoreLabel(filters)}`, clear: { smin: undefined, smax: undefined } });
  if (filters.from) chips.push({ key: "from", label: `From ${day(filters.from)}`, clear: { from: undefined } });
  if (filters.to) chips.push({ key: "to", label: `Until ${day(filters.to)}`, clear: { to: undefined } });
  if (filters.starred) chips.push({ key: "starred", label: "Starred", clear: { starred: undefined } });
  const fieldCount = chips.filter((c) => c.key !== "q").length;

  return (
    <div className="space-y-3">
      <div className="overflow-x-auto border-b">
        <div className="flex">
          {[{ value: "all", label: "Active" }, ...FEEDBACK_STATUSES.map((s) => ({ value: s, label: STATUS_LABELS[s] }))].map((s) => {
            const on = (filters.status ?? "all") === s.value;
            return (
              <button
                key={s.value}
                onClick={() => apply({ status: s.value === "all" ? undefined : (s.value as FeedbackFilters["status"]) })}
                className={cn(
                  "relative shrink-0 px-3 py-2 text-[13px] whitespace-nowrap transition-colors",
                  on ? "font-semibold text-foreground" : "text-muted-foreground hover:text-foreground",
                )}
              >
                {s.label}
                {on && <span className="absolute inset-x-0 -bottom-px h-0.5 bg-primary" />}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-48 flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search comments, names, places, notes…" className="pl-9" aria-label="Search" />
          {pending && <Loader2 className="absolute top-1/2 right-3 size-4 -translate-y-1/2 animate-spin text-muted-foreground" />}
        </div>
        <Button variant="outline" size="sm" className="md:hidden" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-controls="feedback-filter-fields">
          <SlidersHorizontal />
          Filters{fieldCount ? ` (${fieldCount})` : ""}
        </Button>
        <Select value={filters.sort ?? "newest"} onValueChange={(v) => apply({ sort: v as FeedbackFilters["sort"] })}>
          <SelectTrigger className="w-36" aria-label="Sort">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="newest">Newest first</SelectItem>
            <SelectItem value="oldest">Oldest first</SelectItem>
            <SelectItem value="lowest">Lowest score</SelectItem>
            <SelectItem value="highest">Highest score</SelectItem>
          </SelectContent>
        </Select>
        <Button
          variant="outline"
          size="sm"
          aria-pressed={!!filters.starred}
          className={cn(filters.starred && "border-primary bg-primary text-primary-foreground hover:bg-primary/90 hover:text-primary-foreground")}
          onClick={() => apply({ starred: filters.starred ? undefined : true })}
        >
          <span aria-hidden>{filters.starred ? "★" : "☆"}</span>
          Starred
        </Button>
      </div>

      <div id="feedback-filter-fields" className={cn("grid-cols-2 gap-x-2 gap-y-3 sm:grid-cols-3 md:grid md:grid-cols-4 xl:grid-cols-5", open ? "grid" : "hidden")}>
        <Field label="Branch">
          <Select
            value={filters.branch ?? "all"}
            onValueChange={(v) => apply({ branch: v === "all" ? undefined : v, area: undefined, table: undefined })}
          >
            <SelectTrigger className="w-full" aria-label="Branch">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All branches</SelectItem>
              <SelectItem value="none">No table code</SelectItem>
              {places.length > 0 && <SelectSeparator />}
              {places.map((b) => (
                <SelectItem key={b.id} value={b.id}>
                  {b.name} <Count n={b.responses} />
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>

        <Field label="Room">
          <Select
            value={filters.area ?? "all"}
            disabled={noPlace || areaChoices.length === 0}
            onValueChange={(v) => {
              const a = allAreas.find((x) => x.id === v);
              apply(a ? { branch: a.branchId, area: a.id, table: undefined } : { area: undefined, table: undefined });
            }}
          >
            <SelectTrigger className="w-full" aria-label="Room">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{branch ? `All rooms in ${branch.name}` : "All rooms"}</SelectItem>
              {(branch ? [branch] : places).map((b) =>
                b.areas.length === 0 ? null : (
                  <SelectGroup key={b.id}>
                    {!branch && <SelectLabel>{b.name}</SelectLabel>}
                    {b.areas.map((a) => (
                      <SelectItem key={a.id} value={a.id}>
                        {a.name} <Count n={a.responses} />
                      </SelectItem>
                    ))}
                  </SelectGroup>
                ),
              )}
            </SelectContent>
          </Select>
        </Field>

        <Field label="Table">
          <Select
            value={filters.table ?? "all"}
            disabled={noPlace || tableChoices.length === 0}
            onValueChange={(v) => {
              const t = allTables.find((x) => x.id === v);
              apply(t ? { branch: t.branchId, area: t.areaId, table: t.id } : { table: undefined });
            }}
          >
            <SelectTrigger className="w-full" aria-label="Table">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All tables</SelectItem>
              {allAreas
                .filter((a) => tableChoices.some((t) => t.areaId === a.id))
                .map((a) => (
                  <SelectGroup key={a.id}>
                    {!area && <SelectLabel>{branch ? a.name : `${a.branchName} · ${a.name}`}</SelectLabel>}
                    {a.tables.map((t) => (
                      <SelectItem key={t.id} value={t.id}>
                        {tableName(t.label, null)} <Count n={t.responses} />
                      </SelectItem>
                    ))}
                  </SelectGroup>
                ))}
            </SelectContent>
          </Select>
        </Field>

        <Field label="Visit type">
          <Select value={filters.visit ?? "all"} onValueChange={(v) => apply({ visit: v === "all" ? undefined : (v as FeedbackFilters["visit"]) })}>
            <SelectTrigger className="w-full" aria-label="Visit type">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Any visit type</SelectItem>
              {VISIT_OPTIONS.map((o) => (
                <SelectItem key={o.value} value={o.value}>
                  {o.en}
                </SelectItem>
              ))}
              <SelectSeparator />
              <SelectItem value="none">Not given</SelectItem>
            </SelectContent>
          </Select>
        </Field>

        <Field label="Category">
          <Select value={filters.category ?? "all"} onValueChange={(v) => apply({ category: v === "all" ? undefined : v })}>
            <SelectTrigger className="w-full" aria-label="Category">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All categories</SelectItem>
              <SelectItem value="none">Uncategorized</SelectItem>
              {categories.length > 0 && <SelectSeparator />}
              {categories.map((c) => (
                <SelectItem key={c.id} value={c.id}>
                  <span className="size-2" style={{ background: c.color }} />
                  {c.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>

        <Field label="Sentiment">
          <Select value={filters.sentiment ?? "all"} onValueChange={(v) => apply({ sentiment: v === "all" ? undefined : (v as FeedbackFilters["sentiment"]) })}>
            <SelectTrigger className="w-full" aria-label="Sentiment">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Any sentiment</SelectItem>
              <SelectItem value="positive">Positive</SelectItem>
              <SelectItem value="neutral">Neutral</SelectItem>
              <SelectItem value="negative">Negative</SelectItem>
            </SelectContent>
          </Select>
        </Field>

        <Field label="Average score">
          <Select
            value={scoreValue(filters)}
            onValueChange={(v) => {
              const p = SCORE_PRESETS.find((s) => s.value === v);
              apply({ smin: p?.smin, smax: p?.smax });
            }}
          >
            <SelectTrigger className="w-full" aria-label="Average score">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Any score</SelectItem>
              {SCORE_PRESETS.map((s) => (
                <SelectItem key={s.value} value={s.value}>
                  {s.label}
                </SelectItem>
              ))}
              {scoreValue(filters) !== "all" && !SCORE_PRESETS.some((s) => s.value === scoreValue(filters)) && (
                <SelectItem value={scoreValue(filters)}>{scoreLabel(filters)}</SelectItem>
              )}
            </SelectContent>
          </Select>
        </Field>

        <Field label="From" htmlFor="ff-from">
          <Input id="ff-from" type="date" value={filters.from ?? ""} max={filters.to} onChange={(e) => apply({ from: e.target.value || undefined })} />
        </Field>
        <Field label="Until" htmlFor="ff-to">
          <Input id="ff-to" type="date" value={filters.to ?? ""} min={filters.from} onChange={(e) => apply({ to: e.target.value || undefined })} />
        </Field>
      </div>

      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="text-muted-foreground tabular-nums" aria-live="polite">
          {narrowed ? (
            <>
              <span className="font-semibold text-foreground">{total}</span> of {inTab} {inTab === 1 ? "response" : "responses"}
            </>
          ) : (
            <>
              {total} {total === 1 ? "response" : "responses"}
            </>
          )}
        </span>
        {chips.map((c) => (
          <button
            key={c.key}
            type="button"
            onClick={() => {
              if (c.key === "q") setQ("");
              apply(c.clear);
            }}
            className="inline-flex items-center gap-1 border bg-secondary px-2 py-0.5 text-[11px] text-secondary-foreground hover:border-foreground/30"
            aria-label={`Remove filter ${c.label}`}
          >
            {c.label}
            <X className="size-3" />
          </button>
        ))}
        {narrowed && (
          <Button
            variant="ghost"
            size="sm"
            className="h-7"
            onClick={() => {
              setQ("");
              go({ status: filters.status, sort: filters.sort });
            }}
          >
            <X /> Reset filters
          </Button>
        )}
      </div>
    </div>
  );
}

function Field({ label, htmlFor, children }: { label: string; htmlFor?: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0 space-y-1">
      <label htmlFor={htmlFor} className="block text-[11px] text-muted-foreground">
        {label}
      </label>
      {children}
    </div>
  );
}

function Count({ n }: { n: number }) {
  return <span className="text-muted-foreground tabular-nums">({n})</span>;
}
