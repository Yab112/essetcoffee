import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { TrayToggle } from "./sample-tray";

// One lot as a "spec row": photo, name and cup notes, then a labelled strip of
// the specs a buyer compares. Readable down a list like a table, without the
// grid of column headers. Plain props, so the server-rendered home page and the
// client-side filtered offer list share it.

export type LotRowData = {
  href: string;
  image: string | null;
  lotCode: string;
  name: string;
  origin: string;
  process: string;
  grade: string;
  altitude: string;
  notes: string[];
  status: string;
  statusLabel: string;
};

export type LotRowLabels = {
  process: string;
  grade: string;
  altitude: string;
  status: string;
  addSample: string;
  added: string;
};

export function LotRow({ lot, labels, index }: { lot: LotRowData; labels: LotRowLabels; index?: number }) {
  const specs: [string, React.ReactNode][] = [
    [labels.process, lot.process],
    [labels.grade, lot.grade],
    [
      labels.altitude,
      <span key="a" className="num" dir="ltr">
        {lot.altitude}
      </span>,
    ],
    [labels.status, <StatusDot key="s" status={lot.status} label={lot.statusLabel} />],
  ];
  return (
    <li className="group relative border-t border-line transition-colors before:absolute before:inset-y-0 before:start-0 before:w-[3px] before:bg-forest before:opacity-0 before:transition-opacity hover:bg-mist/60 hover:before:opacity-100">
      <div className="grid grid-cols-[5rem_minmax(0,1fr)_auto] items-center gap-x-5 gap-y-4 py-6 md:grid-cols-[8.5rem_minmax(0,1.15fr)_minmax(0,1.35fr)_auto] md:gap-x-8 md:px-3">
        <div className="photo photo-zoom aspect-square md:aspect-[4/3]">
          {lot.image && <Image src={lot.image} alt="" fill sizes="(min-width: 768px) 136px, 80px" className="object-cover" />}
        </div>

        <div className="min-w-0">
          <p className="num truncate text-[0.68rem] font-semibold tracking-[0.14em] text-ink-mute uppercase">
            {index !== undefined && <span className="me-2 text-forest">{String(index + 1).padStart(2, "0")}</span>}
            {lot.lotCode}
            {lot.origin && <span className="tracking-normal normal-case"> · {lot.origin}</span>}
          </p>
          <h3 className="mt-1.5 font-display text-[1.35rem] leading-tight md:text-[1.75rem]">
            <Link href={lot.href} className="after:absolute after:inset-0">
              {lot.name}
            </Link>
          </h3>
          {lot.notes.length > 0 && (
            <p className="mt-1.5 truncate font-display text-[1.05rem] text-ink-soft italic md:text-lg">{lot.notes.join(", ")}</p>
          )}
        </div>

        <dl className="col-span-3 row-start-2 grid grid-cols-2 gap-y-3 sm:grid-cols-4 md:col-span-1 md:row-start-auto">
          {specs.map(([k, v], i) => (
            <div key={k} className={cn("min-w-0 pe-3", i > 0 && "sm:border-s sm:border-line sm:ps-4")}>
              <dt className="text-[0.66rem] font-semibold tracking-[0.12em] text-ink-mute uppercase">{k}</dt>
              <dd className="mt-1 truncate text-sm">{v}</dd>
            </div>
          ))}
        </dl>

        <div className="relative z-10 col-start-3 row-start-1 md:col-start-auto md:row-start-auto">
          {lot.status !== "sold_out" && <TrayToggle code={lot.lotCode} addLabel={labels.addSample} addedLabel={labels.added} />}
        </div>
      </div>
    </li>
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
