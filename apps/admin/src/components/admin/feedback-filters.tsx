"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectSeparator, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { FEEDBACK_STATUSES, STATUS_LABELS } from "@eset/shared/feedback-status";
import type { FeedbackFilters } from "@/lib/data/feedback";

type Cat = { id: string; name: string; color: string };

export function FeedbackFiltersBar({ filters, categories }: { filters: FeedbackFilters; categories: Cat[] }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [q, setQ] = useState(filters.q ?? "");

  function apply(patch: Partial<Record<keyof FeedbackFilters, string | undefined>>) {
    const next: Record<string, string | undefined> = {
      q: filters.q,
      status: filters.status,
      category: filters.category,
      sentiment: filters.sentiment,
      starred: filters.starred ? "1" : undefined,
      sort: filters.sort === "newest" ? undefined : filters.sort,
      ...patch,
      page: undefined, // reset pagination when filters change
    };
    const params = new URLSearchParams();
    for (const [k, v] of Object.entries(next)) if (v && v !== "all") params.set(k, v);
    const qs = params.toString();
    startTransition(() => router.push(`/admin/feedback${qs ? `?${qs}` : ""}`, { scroll: false }));
  }

  // Debounced search
  useEffect(() => {
    if (q === (filters.q ?? "")) return;
    const id = setTimeout(() => apply({ q: q.trim() || undefined }), 350);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  const hasFilters = !!(filters.q || filters.status || filters.category || filters.sentiment || filters.starred);

  return (
    <div className="space-y-3">
      <div className="overflow-x-auto border-b">
        <div className="flex">
          {[{ value: "all", label: "Active" }, ...FEEDBACK_STATUSES.map((s) => ({ value: s, label: STATUS_LABELS[s] }))].map(
            (s) => {
              const on = (filters.status ?? "all") === s.value;
              return (
                <button
                  key={s.value}
                  onClick={() => apply({ status: s.value })}
                  className={cn(
                    "relative shrink-0 px-3 py-2 text-[13px] whitespace-nowrap transition-colors",
                    on ? "font-semibold text-foreground" : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {s.label}
                  {on && <span className="absolute inset-x-0 -bottom-px h-0.5 bg-primary" />}
                </button>
              );
            },
          )}
        </div>
      </div>

      <div className="flex flex-col gap-2 md:flex-row md:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search comments, names, notes…"
            className="pl-9"
          />
          {pending && (
            <Loader2 className="absolute top-1/2 right-3 size-4 -translate-y-1/2 animate-spin text-muted-foreground" />
          )}
        </div>
        <div className="grid grid-cols-2 gap-2 sm:flex">
          <Select value={filters.category ?? "all"} onValueChange={(v) => apply({ category: v })}>
            <SelectTrigger className="w-full sm:w-40">
              <SelectValue placeholder="Category" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All categories</SelectItem>
              <SelectItem value="none">Uncategorized</SelectItem>
              <SelectSeparator />
              {categories.map((c) => (
                <SelectItem key={c.id} value={c.id}>
                  <span className="size-2" style={{ background: c.color }} />
                  {c.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={filters.sentiment ?? "all"} onValueChange={(v) => apply({ sentiment: v })}>
            <SelectTrigger className="w-full sm:w-36">
              <SelectValue placeholder="Sentiment" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Any sentiment</SelectItem>
              <SelectItem value="positive">Positive</SelectItem>
              <SelectItem value="neutral">Neutral</SelectItem>
              <SelectItem value="negative">Negative</SelectItem>
            </SelectContent>
          </Select>
          <Select value={filters.sort ?? "newest"} onValueChange={(v) => apply({ sort: v === "newest" ? undefined : v })}>
            <SelectTrigger className="w-full sm:w-36">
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
            className={cn(filters.starred && "border-primary bg-primary text-primary-foreground hover:bg-primary/90 hover:text-primary-foreground")}
            onClick={() => apply({ starred: filters.starred ? undefined : "1" })}
          >
            <span aria-hidden>{filters.starred ? "★" : "☆"}</span>
            Starred
          </Button>
        </div>
        {hasFilters && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setQ("");
              startTransition(() => router.push("/admin/feedback", { scroll: false }));
            }}
          >
            <X /> Clear
          </Button>
        )}
      </div>
    </div>
  );
}
