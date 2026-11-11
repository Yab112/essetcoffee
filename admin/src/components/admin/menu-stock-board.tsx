"use client";

import { useMemo, useState, useTransition } from "react";
import { Search, X } from "lucide-react";
import { toast } from "sonner";
import { Input } from "@eset/ui/input";
import { cn } from "@eset/ui/utils";
import type { StockBoardSection } from "@/lib/data/menu";
import { setMenuItemFlag } from "@/server/menu-actions";
import { Thumb } from "./content-bits";
import { EmptyState } from "./kit";

type BoardItem = StockBoardSection["items"][number];

/** Café → Sold out: one big switch per item, for the barista's phone. Each tap is saved at once. */
export function StockBoard({ sections }: { sections: StockBoardSection[] }) {
  const [q, setQ] = useState("");
  const [onlyOut, setOnlyOut] = useState(false);
  const query = q.trim().toLowerCase();
  const soldOut = sections.reduce((n, s) => n + s.items.filter((i) => !i.available).length, 0);
  const shown = useMemo(
    () =>
      sections
        .map((s) => ({ ...s, items: s.items.filter((i) => (!onlyOut || !i.available) && (!query || i.name.toLowerCase().includes(query) || i.nameAm?.toLowerCase().includes(query))) }))
        .filter((s) => s.items.length),
    [sections, query, onlyOut],
  );

  if (!sections.some((s) => s.items.length)) return <EmptyState title="No menu items yet">Items added in Café → Menu show up here.</EmptyState>;

  return (
    <div className="mx-auto max-w-2xl">
      <div className="sticky top-11 z-10 -mx-4 space-y-2 border-b bg-background/95 px-4 py-3 backdrop-blur lg:top-0">
        <div className="relative">
          <Search className="pointer-events-none absolute start-3 top-1/2 size-5 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Find an item · ፈልግ"
            aria-label="Find an item"
            enterKeyHint="search"
            className="h-12 ps-10 pe-10 text-base"
          />
          {q && (
            <button type="button" onClick={() => setQ("")} aria-label="Clear search" className="absolute end-2 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center text-muted-foreground">
              <X className="size-5" />
            </button>
          )}
        </div>
        <div className="flex items-center gap-2 text-sm">
          <button
            type="button"
            aria-pressed={onlyOut}
            onClick={() => setOnlyOut((v) => !v)}
            className={cn("h-9 border px-3", onlyOut ? "border-destructive bg-destructive text-white" : "bg-card")}
          >
            Sold out only · ያለቁ ብቻ
          </button>
          <span className={cn("ms-auto tabular-nums", soldOut ? "font-semibold text-destructive" : "text-muted-foreground")} aria-live="polite">
            {soldOut ? `${soldOut} sold out` : "Everything available"}
          </span>
        </div>
      </div>

      {shown.length === 0 ? (
        <p className="py-12 text-center text-sm text-muted-foreground">{onlyOut && !query ? "Nothing is sold out." : "No items match."}</p>
      ) : (
        shown.map((s) => (
          <section key={s.id} aria-labelledby={`sb-${s.id}`} className="mt-6">
            <h2 id={`sb-${s.id}`} className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
              {s.name}
              {s.nameAm && (
                <span lang="am" className="ms-2 font-normal normal-case">
                  {s.nameAm}
                </span>
              )}
            </h2>
            <ul className="mt-2 divide-y border bg-card">
              {s.items.map((i) => (
                <StockRow key={`${i.id}:${i.available}`} item={i} />
              ))}
            </ul>
          </section>
        ))
      )}
    </div>
  );
}

function StockRow({ item: i }: { item: BoardItem }) {
  const [on, setOn] = useState(i.available);
  const [pending, start] = useTransition();
  const flip = () => {
    const next = !on;
    setOn(next);
    start(async () => {
      const r = await setMenuItemFlag(i.id, "available", next).catch(() => ({ ok: false }));
      if (!r.ok) {
        setOn(!next);
        toast.error(`Couldn’t save ${i.name}. Try again.`);
      } else toast.success(next ? `${i.name}: available again` : `${i.name}: sold out`);
    });
  };
  return (
    <li className={cn("flex min-h-16 items-center gap-3 px-3 py-2", !on && "bg-destructive/5")}>
      <Thumb src={i.photo} className="size-12 shrink-0" />
      <div className="min-w-0 flex-1">
        <p className={cn("text-[15px] leading-snug font-medium", !on && "text-muted-foreground line-through decoration-destructive/60")}>{i.name}</p>
        {i.nameAm && (
          <p lang="am" className="text-sm text-muted-foreground">
            {i.nameAm}
          </p>
        )}
        {!i.visible && <p className="text-xs text-muted-foreground">Hidden from guests</p>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={on}
        aria-label={`${i.name} available`}
        aria-busy={pending || undefined}
        onClick={flip}
        className={cn(
          "relative flex h-11 w-[7.5rem] shrink-0 items-center rounded-full border-2 px-1 text-xs font-semibold transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
          on ? "border-emerald-600 bg-emerald-600 text-white" : "border-destructive bg-card text-destructive",
        )}
      >
        <span aria-hidden className={cn("absolute top-1/2 size-8 -translate-y-1/2 rounded-full shadow transition-[inset-inline-start]", on ? "start-[calc(100%-2.25rem)] bg-white" : "start-1 bg-destructive")} />
        <span className={cn("w-full text-center", on ? "pe-8" : "ps-8")}>{on ? "Available" : "Sold out"}</span>
      </button>
    </li>
  );
}
