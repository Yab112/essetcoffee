import Link from "next/link";
import { cn } from "@/lib/utils";
import { Img } from "./img";
import { TrayToggle } from "./sample-tray";

// The offer as a real table, the way green-coffee importers publish it
// (lot code first, specs in fixed columns, a sample action at the row's end).
// Plain props and no hooks, so the server-rendered home and region pages and
// the client-side filtered offer list share it.
//
// Phones keep the table, with two columns: the coffee (its specs folded into a
// line beneath the name) and the sample button.

export type LotRowData = {
  href: string;
  image: string | null;
  lotCode: string;
  name: string;
  origin: string;
  process: string;
  grade: string;
  tier: string;
  altitude: string;
  cropYear?: string;
  notes: string[];
  status: string;
  statusLabel: string;
};

export type LotTableLabels = {
  lot: string;
  coffee: string;
  origin: string;
  process: string;
  grade: string;
  altitude: string;
  status: string;
  sample: string;
  addSample: string;
  added: string;
};

export function LotTable({
  lots,
  labels,
  tone = "paper",
  sticky = false,
  showOrigin = true,
}: {
  lots: LotRowData[];
  labels: LotTableLabels;
  /** Background the table sits on, so the sticky header matches it. */
  tone?: "paper" | "mist";
  sticky?: boolean;
  showOrigin?: boolean;
}) {
  const th = cn(
    "py-3 pe-4 text-start text-[0.68rem] font-semibold tracking-[0.12em] whitespace-nowrap text-ink-mute uppercase",
    sticky && "md:sticky md:top-[var(--header-h)] md:z-10",
    tone === "mist" ? "bg-mist" : "bg-paper",
  );
  return (
    <table className="lots w-full border-collapse text-[0.9rem]">
      <thead>
        <tr className="border-b border-ink/70">
          <th scope="col" className={cn(th, "hidden w-[9.5rem] md:table-cell")}>
            {labels.lot}
          </th>
          <th scope="col" className={th}>
            {labels.coffee}
          </th>
          {showOrigin && (
            <th scope="col" className={cn(th, "hidden lg:table-cell")}>
              {labels.origin}
            </th>
          )}
          <th scope="col" className={cn(th, "hidden md:table-cell")}>
            {labels.process}
          </th>
          <th scope="col" className={cn(th, "hidden md:table-cell")}>
            {labels.grade}
          </th>
          <th scope="col" className={cn(th, "hidden xl:table-cell")}>
            {labels.altitude}
          </th>
          <th scope="col" className={cn(th, "hidden md:table-cell")}>
            {labels.status}
          </th>
          <th scope="col" className={cn(th, "pe-0 text-end")}>
            <span className="sr-only md:not-sr-only">{labels.sample}</span>
          </th>
        </tr>
      </thead>
      <tbody>
        {lots.map((lot) => (
          <LotTableRow key={lot.lotCode} lot={lot} labels={labels} showOrigin={showOrigin} />
        ))}
      </tbody>
    </table>
  );
}

function LotTableRow({ lot, labels, showOrigin }: { lot: LotRowData; labels: LotTableLabels; showOrigin: boolean }) {
  const sold = lot.status === "sold_out";
  const td = "py-4 pe-4 align-middle";
  return (
    <tr className={cn("relative border-b border-line transition-colors hover:bg-forest/[0.045]", sold && "text-ink-mute")}>
      <td className={cn(td, "hidden md:table-cell")}>
        <span className="num text-[0.78rem] font-semibold tracking-[0.06em] whitespace-nowrap">{lot.lotCode}</span>
      </td>
      <td className={cn(td, "w-full md:w-auto")}>
        <div className="flex items-center gap-4">
          <div className="photo hidden aspect-[4/3] w-16 shrink-0 sm:block">
            {lot.image && <Img src={lot.image} fill sizes="64px" className="object-cover" />}
          </div>
          <div className="min-w-0">
            <Link href={lot.href} className="font-display text-[1.2rem] leading-tight text-ink after:absolute after:inset-0 hover:text-forest md:text-[1.3rem]">
              {lot.name}
            </Link>
            {lot.notes.length > 0 && <p className="mt-0.5 font-display text-[0.98rem] text-ink-soft italic">{lot.notes.join(", ")}</p>}
            {/* Phones: the specs the hidden columns carry, on one line. */}
            <p className="mt-1.5 text-[0.8rem] text-ink-mute md:hidden">
              <span className="num">{lot.lotCode}</span> · {lot.process} · {lot.grade} ·{" "}
              <StatusDot status={lot.status} label={lot.statusLabel} />
            </p>
          </div>
        </div>
      </td>
      {showOrigin && <td className={cn(td, "hidden whitespace-nowrap lg:table-cell")}>{lot.origin}</td>}
      <td className={cn(td, "hidden whitespace-nowrap md:table-cell")}>{lot.process}</td>
      <td className={cn(td, "hidden whitespace-nowrap md:table-cell")}>
        <span className="num">{lot.grade}</span>
        <span className="block text-[0.78rem] text-ink-mute">{lot.tier}</span>
      </td>
      <td className={cn(td, "hidden whitespace-nowrap xl:table-cell")}>
        <span className="num" dir="ltr">
          {lot.altitude}
        </span>
      </td>
      <td className={cn(td, "hidden md:table-cell")}>
        <StatusDot status={lot.status} label={lot.statusLabel} />
      </td>
      <td className={cn(td, "pe-0 text-end")}>
        {!sold && <TrayToggle code={lot.lotCode} addLabel={labels.addSample} addedLabel={labels.added} />}
      </td>
    </tr>
  );
}

export function StatusDot({ status, label }: { status: string; label: string }) {
  const color =
    status === "spot" ? "bg-forest" : status === "sold_out" ? "bg-ink-mute/40" : status === "afloat" ? "bg-sun" : "bg-cherry";
  return (
    <span className="inline-flex items-center gap-2 whitespace-nowrap">
      <span className={cn("size-1.5 rounded-full", color)} />
      {label}
    </span>
  );
}
