"use client";

import { useEffect, useMemo, useState } from "react";
import { LotTable, type LotTableLabels } from "./lot-row";

// Client-side filtering over the (static, cached) offer list. Filters live in
// the URL query so a filtered view can be shared, but the page itself stays a
// prerendered static file — filtering never round-trips to the server.

export type OfferItem = {
  id: string;
  slug: string;
  lotCode: string;
  name: string;
  origin: string;
  originSlug: string;
  process: string;
  processLabel: string;
  grade: string;
  tier: string;
  tierLabel: string;
  altitude: string;
  notes: string[];
  status: string;
  statusLabel: string;
  cropYear: string;
  bags: number | null;
  image: string | null;
  href: string;
};

type Labels = {
  table: LotTableLabels;
  /** File name for the CSV download, without extension. */
  fileName: string;
  all: string;
  process: string;
  tier: string;
  origin: string;
  status: string;
  clear: string;
  results: string;
  empty: string;
  downloadCsv: string;
};

type Facet = "process" | "tier" | "origin" | "status";
const FACETS: Facet[] = ["origin", "process", "tier", "status"];

export function OfferList({ items, labels }: { items: OfferItem[]; labels: Labels }) {
  const [sel, setSel] = useState<Record<Facet, string | null>>({ process: null, tier: null, origin: null, status: null });

  // Hydrate filters from the URL after mount (the HTML is identical for everyone).
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time sync from URL
    setSel({ process: q.get("process"), tier: q.get("tier"), origin: q.get("origin"), status: q.get("status") });
  }, []);

  const update = (facet: Facet, value: string | null) => {
    const next = { ...sel, [facet]: sel[facet] === value ? null : value };
    setSel(next);
    const q = new URLSearchParams(window.location.search);
    for (const f of FACETS) {
      if (next[f]) q.set(f, next[f]!);
      else q.delete(f);
    }
    q.delete("type");
    const qs = q.toString();
    window.history.replaceState(null, "", `${window.location.pathname}${qs ? `?${qs}` : ""}`);
  };

  const options = useMemo(() => {
    const uniq = (pick: (i: OfferItem) => [string, string]) => {
      const m = new Map<string, string>();
      for (const i of items) {
        const [k, v] = pick(i);
        if (k && !m.has(k)) m.set(k, v);
      }
      return [...m.entries()];
    };
    return {
      origin: uniq((i) => [i.originSlug, i.origin]),
      process: uniq((i) => [i.process, i.processLabel]),
      tier: uniq((i) => [i.tier, i.tierLabel]),
      status: uniq((i) => [i.status, i.statusLabel]),
    } satisfies Record<Facet, [string, string][]>;
  }, [items]);

  const shown = items.filter(
    (i) =>
      (!sel.origin || i.originSlug === sel.origin) &&
      (!sel.process || i.process === sel.process) &&
      (!sel.tier || i.tier === sel.tier) &&
      (!sel.status || i.status === sel.status),
  );
  const active = FACETS.some((f) => sel[f]);
  // How many lots each option would show, given the other filters: the counts
  // importers expect beside "Spot", "Afloat" and so on.
  const counts = useMemo(() => {
    const key: Record<Facet, (i: OfferItem) => string> = {
      origin: (i) => i.originSlug,
      process: (i) => i.process,
      tier: (i) => i.tier,
      status: (i) => i.status,
    };
    const out = {} as Record<Facet, Map<string, number>>;
    for (const f of FACETS) {
      const m = new Map<string, number>();
      for (const i of items) {
        if (FACETS.some((g) => g !== f && sel[g] && key[g](i) !== sel[g])) continue;
        m.set(key[f](i), (m.get(key[f](i)) ?? 0) + 1);
      }
      out[f] = m;
    }
    return out;
  }, [items, sel]);

  const downloadCsv = () => {
    const head = ["Lot", "Coffee", "Origin", "Process", "Grade", "Quality", "Altitude", "Cup notes", "Crop year", "Status"];
    const rows = shown.map((i) => [i.lotCode, i.name, i.origin, i.processLabel, i.grade, i.tierLabel, i.altitude, i.notes.join("; "), i.cropYear, i.statusLabel]);
    const csv = [head, ...rows].map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: `${labels.fileName}.csv` });
    a.click();
    URL.revokeObjectURL(url);
  };

  const facetLabel: Record<Facet, string> = { origin: labels.origin, process: labels.process, tier: labels.tier, status: labels.status };

  return (
    <div>
      <div className="grid gap-x-8 gap-y-5 border-y border-line py-6 md:grid-cols-2 lg:grid-cols-4">
        {FACETS.map((f) => (
          <fieldset key={f}>
            <legend className="eyebrow mb-3">{facetLabel[f]}</legend>
            <div className="flex flex-wrap gap-2">
              {options[f].map(([value, label]) => (
                <button key={value} type="button" className="chip" aria-pressed={sel[f] === value} onClick={() => update(f, value)}>
                  {label}
                  <span className="num ms-1.5 text-[0.72rem] opacity-60">{counts[f].get(value) ?? 0}</span>
                </button>
              ))}
            </div>
          </fieldset>
        ))}
      </div>

      <div className="flex items-center justify-between gap-4 py-4 text-sm text-ink-mute">
        <p className="num" aria-live="polite">
          {labels.results.replace("{n}", String(shown.length))}
        </p>
        <div className="flex items-center gap-5">
          {active && (
            <button
              type="button"
              className="link"
              onClick={() => {
                setSel({ process: null, tier: null, origin: null, status: null });
                window.history.replaceState(null, "", window.location.pathname);
              }}
            >
              {labels.clear}
            </button>
          )}
          <button type="button" className="link text-ink" onClick={downloadCsv}>
            {labels.downloadCsv}
          </button>
        </div>
      </div>

      {shown.length === 0 ? (
        <p className="border-t border-line py-16 text-center text-ink-mute">{labels.empty}</p>
      ) : (
        <LotTable
          sticky
          labels={labels.table}
          lots={shown.map((i) => ({
            href: i.href,
            image: i.image,
            lotCode: i.lotCode,
            name: i.name,
            origin: i.origin,
            process: i.processLabel,
            grade: i.grade,
            tier: i.tierLabel,
            altitude: i.altitude,
            cropYear: i.cropYear,
            notes: i.notes,
            status: i.status,
            statusLabel: i.statusLabel,
          }))}
        />
      )}
    </div>
  );
}
