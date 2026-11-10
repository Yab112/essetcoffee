import { cn } from "@eset/ui/utils";
import type { InquiryKind, InquiryStatus } from "@eset/core/types/content";
import { StatusBadge, type Tone } from "./kit";

export const KIND_LABELS: Record<InquiryKind, string> = {
  sample: "Samples",
  quote: "Price offer",
  contact: "Contact",
  meeting: "Call",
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

const STATUS_TONE: Record<InquiryStatus, Tone> = {
  new: "info",
  contacted: "neutral",
  samples_sent: "neutral",
  negotiating: "warning",
  won: "good",
  lost: "critical",
  archived: "neutral",
};

/** What kind of request: a plain outlined tag (it is a category, not a state). */
export function KindBadge({ kind, className }: { kind: InquiryKind; className?: string }) {
  return (
    <span className={cn("inline-flex items-center border px-1.5 py-px text-[11px] font-medium whitespace-nowrap", className)}>
      {KIND_LABELS[kind] ?? kind}
    </span>
  );
}

export function InquiryStatusBadge({ status, className }: { status: InquiryStatus; className?: string }) {
  return (
    <StatusBadge tone={STATUS_TONE[status] ?? "neutral"} className={className}>
      {STATUS_LABELS[status] ?? status}
    </StatusBadge>
  );
}

export function LotChips({ lots, max = 3 }: { lots: string[]; max?: number }) {
  if (!lots.length) return <span className="text-muted-foreground">—</span>;
  return (
    <span className="flex flex-wrap gap-1">
      {lots.slice(0, max).map((l) => (
        <span key={l} className="border px-1 py-px font-mono text-[10.5px] text-foreground/80">
          {l}
        </span>
      ))}
      {lots.length > max && <span className="px-1 py-px text-[11px] text-muted-foreground">+{lots.length - max}</span>}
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
