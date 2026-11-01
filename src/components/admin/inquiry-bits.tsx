import { cn } from "@/lib/utils";
import type { InquiryKind, InquiryStatus } from "@/lib/db/content-entities";

export const KIND_LABELS: Record<InquiryKind, string> = {
  sample: "Samples",
  quote: "Price offer",
  contact: "Contact",
  meeting: "Call",
};

const KIND_TONE: Record<InquiryKind, string> = {
  sample: "bg-emerald-50 text-emerald-800 ring-emerald-200 dark:bg-emerald-950 dark:text-emerald-200 dark:ring-emerald-900",
  quote: "bg-amber-50 text-amber-800 ring-amber-200 dark:bg-amber-950 dark:text-amber-200 dark:ring-amber-900",
  contact: "bg-slate-100 text-slate-700 ring-slate-200 dark:bg-slate-900 dark:text-slate-300 dark:ring-slate-800",
  meeting: "bg-sky-50 text-sky-800 ring-sky-200 dark:bg-sky-950 dark:text-sky-200 dark:ring-sky-900",
};

export const STATUS_LABELS: Record<InquiryStatus, string> = {
  new: "New",
  contacted: "Contacted",
  samples_sent: "Samples sent",
  negotiating: "Negotiating",
  won: "Won",
  lost: "Lost",
  archived: "Archived",
};

const STATUS_TONE: Record<InquiryStatus, string> = {
  new: "bg-primary text-primary-foreground ring-primary",
  contacted: "bg-secondary text-secondary-foreground ring-border",
  samples_sent: "bg-emerald-50 text-emerald-800 ring-emerald-200 dark:bg-emerald-950 dark:text-emerald-200 dark:ring-emerald-900",
  negotiating: "bg-amber-50 text-amber-800 ring-amber-200 dark:bg-amber-950 dark:text-amber-200 dark:ring-amber-900",
  won: "bg-positive/15 text-positive ring-positive/30",
  lost: "bg-destructive/10 text-destructive ring-destructive/25",
  archived: "bg-muted text-muted-foreground ring-border",
};

const pill = "inline-flex items-center rounded px-1.5 py-0.5 text-[11px] font-semibold whitespace-nowrap ring-1 ring-inset";

export function KindBadge({ kind, className }: { kind: InquiryKind; className?: string }) {
  return <span className={cn(pill, KIND_TONE[kind] ?? KIND_TONE.contact, className)}>{KIND_LABELS[kind] ?? kind}</span>;
}

export function InquiryStatusBadge({ status, className }: { status: InquiryStatus; className?: string }) {
  return <span className={cn(pill, STATUS_TONE[status] ?? STATUS_TONE.archived, className)}>{STATUS_LABELS[status] ?? status}</span>;
}

export function LotChips({ lots, max = 3 }: { lots: string[]; max?: number }) {
  if (!lots.length) return <span className="text-muted-foreground">—</span>;
  return (
    <span className="flex flex-wrap gap-1">
      {lots.slice(0, max).map((l) => (
        <span key={l} className="rounded bg-muted px-1.5 py-0.5 font-mono text-[10.5px] text-foreground/80">
          {l}
        </span>
      ))}
      {lots.length > max && <span className="px-1 py-0.5 text-[11px] text-muted-foreground">+{lots.length - max}</span>}
    </span>
  );
}

/** Digits only, when the number looks international (starts with + or 00 and is long enough). */
export function whatsappNumber(phone: string | null | undefined) {
  if (!phone) return null;
  const t = phone.trim();
  if (!/^(\+|00)/.test(t)) return null;
  const digits = t.replace(/\D/g, "").replace(/^00/, "");
  return digits.length >= 8 ? digits : null;
}
