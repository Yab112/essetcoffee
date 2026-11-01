"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { cn } from "@/lib/utils";
import { TrayToggle } from "./sample-tray";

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
  all: string;
  process: string;
  tier: string;
  origin: string;
  status: string;
  clear: string;
  results: string;
  empty: string;
  addSample: string;
  added: string;
  downloadCsv: string;
  colLot: string;
  colProcess: string;
  colGrade: string;
  colAltitude: string;
  colNotes: string;
  colStatus: string;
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

  const downloadCsv = () => {
    const head = ["Lot", "Coffee", "Origin", "Process", "Grade", "Quality", "Altitude", "Cup notes", "Crop year", "Status"];
    const rows = shown.map((i) => [i.lotCode, i.name, i.origin, i.processLabel, i.grade, i.tierLabel, i.altitude, i.notes.join("; "), i.cropYear, i.statusLabel]);
    const csv = [head, ...rows].map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: "eset-coffee-offer-list.csv" });
    a.click();
    URL.revokeObjectURL(url);
  };

  const facetLabel: Record<Facet, string> = { origin: labels.origin, process: labels.process, tier: labels.tier, status: labels.status };

  return (
    <div>
      <div className="grid gap-6 border-y border-line py-8 md:grid-cols-2 lg:grid-cols-4">
        {FACETS.map((f) => (
          <fieldset key={f}>
            <legend className="eyebrow mb-3">{facetLabel[f]}</legend>
            <div className="flex flex-wrap gap-2">
              {options[f].map(([value, label]) => (
                <button key={value} type="button" className="chip" aria-pressed={sel[f] === value} onClick={() => update(f, value)}>
                  {label}
                </button>
              ))}
            </div>
          </fieldset>
        ))}
      </div>

      <div className="flex items-center justify-between gap-4 py-5 text-sm text-ink-mute">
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
        <>
          {/* Desktop: a real data table */}
          <table className="hidden w-full border-collapse text-sm lg:table">
            <thead>
              <tr className="border-t border-line text-start text-xs text-ink-mute">
                <th className="py-3 text-start font-medium" colSpan={2}>
                  {labels.colLot}
                </th>
                <th className="py-3 text-start font-medium">{labels.colProcess}</th>
                <th className="py-3 text-start font-medium">{labels.colGrade}</th>
                <th className="py-3 text-start font-medium">{labels.colAltitude}</th>
                <th className="py-3 text-start font-medium">{labels.colNotes}</th>
                <th className="py-3 text-start font-medium">{labels.colStatus}</th>
                <th className="w-12" />
              </tr>
            </thead>
            <tbody>
              {shown.map((i) => (
                <tr key={i.id} className="group relative border-t border-line align-middle transition-colors hover:bg-mist/70">
                  <td className="w-20 py-5 pe-4">
                    <div className="photo relative aspect-square w-16">
                      {i.image && <Image src={i.image} alt="" fill sizes="64px" className="object-cover" />}
                    </div>
                  </td>
                  <td className="py-5 pe-6">
                    <p className="num text-[0.7rem] font-semibold tracking-[0.14em] text-ink-mute uppercase">{i.lotCode}</p>
                    <Link href={i.href} className="mt-1 block font-display text-[1.45rem] leading-tight after:absolute after:inset-0">
                      {i.name}
                    </Link>
                  </td>
                  <td className="py-5 pe-6 text-ink-soft">{i.processLabel}</td>
                  <td className="py-5 pe-6 text-ink-soft">
                    <span className="num">{i.grade}</span> · {i.tierLabel}
                  </td>
                  <td className="num py-5 pe-6 whitespace-nowrap text-ink-soft" dir="ltr">
                    {i.altitude}
                  </td>
                  <td className="max-w-64 py-5 pe-6 text-ink-soft">{i.notes.join(" · ")}</td>
                  <td className="py-5 pe-4">
                    <Status status={i.status} label={i.statusLabel} />
                  </td>
                  <td className="py-5">
                    {i.status !== "sold_out" && <TrayToggle code={i.lotCode} addLabel={labels.addSample} addedLabel={labels.added} />}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Mobile and tablet: stacked rows */}
          <ul className="border-b border-line lg:hidden">
            {shown.map((i) => (
              <li key={i.id} className="relative grid grid-cols-[4.5rem_1fr_auto] gap-4 border-t border-line py-5">
                <div className="photo relative aspect-square">
                  {i.image && <Image src={i.image} alt="" fill sizes="72px" className="object-cover" />}
                </div>
                <div className="min-w-0">
                  <p className="num text-[0.68rem] font-semibold tracking-[0.12em] text-ink-mute uppercase">{i.lotCode}</p>
                  <Link href={i.href} className="mt-1 block font-display text-xl leading-tight after:absolute after:inset-0">
                    {i.name}
                  </Link>
                  <p className="mt-2 text-sm text-ink-soft">
                    {i.processLabel} · <span className="num">{i.grade}</span> ·{" "}
                    <span className="num" dir="ltr">
                      {i.altitude}
                    </span>
                  </p>
                  <p className="mt-1 truncate text-sm text-ink-mute">{i.notes.join(" · ")}</p>
                  <div className="mt-2">
                    <Status status={i.status} label={i.statusLabel} />
                  </div>
                </div>
                <div>
                  {i.status !== "sold_out" && <TrayToggle code={i.lotCode} addLabel={labels.addSample} addedLabel={labels.added} />}
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

function Status({ status, label }: { status: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-2 text-sm whitespace-nowrap">
      <span
        className={cn(
          "size-1.5 rounded-full",
          status === "spot" ? "bg-forest" : status === "sold_out" ? "bg-ink-mute/40" : status === "afloat" ? "bg-[#c9973b]" : "bg-cherry",
        )}
      />
      {label}
    </span>
  );
}
