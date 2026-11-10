import { cn } from "@eset/ui/utils";
import { STATUS_LABELS, type FeedbackStatus, type Sentiment } from "@eset/core/feedback-status";
import { StatusBadge as Badge, type Tone } from "./kit";

const STATUS_TONE: Record<FeedbackStatus, Tone> = {
  new: "info",
  in_review: "warning",
  resolved: "good",
  archived: "neutral",
};

/** Status of a guest feedback response. */
export function StatusBadge({ status, className }: { status: FeedbackStatus; className?: string }) {
  return (
    <Badge tone={STATUS_TONE[status]} className={className}>
      {STATUS_LABELS[status]}
    </Badge>
  );
}

const SENTIMENT_STYLES: Record<Sentiment, string> = {
  positive: "text-positive",
  neutral: "text-neutral",
  negative: "text-negative",
};

export function SentimentDot({ sentiment, className }: { sentiment: Sentiment; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 text-xs capitalize", className)}>
      <span aria-hidden className={cn("size-2 bg-current", SENTIMENT_STYLES[sentiment])} />
      {sentiment}
    </span>
  );
}

export function CategoryBadge({ category }: { category?: { name: string; color: string } | null }) {
  if (!category) return <span className="text-xs text-muted-foreground">—</span>;
  return (
    <span className="inline-flex max-w-40 items-center gap-1.5 border px-1.5 py-px text-[11px] font-medium">
      <span aria-hidden className="size-2 shrink-0" style={{ background: category.color }} />
      <span className="truncate">{category.name}</span>
    </span>
  );
}

export function scoreTone(score: number) {
  if (score >= 4) return "text-positive";
  if (score >= 3) return "text-neutral";
  return "text-negative";
}

export function ScorePill({ score, className }: { score: number; className?: string }) {
  return (
    <span className={cn("inline-flex items-baseline text-sm font-semibold tabular-nums", scoreTone(score), className)}>
      {score.toFixed(1)}
      <span className="text-[0.7em] font-normal text-muted-foreground">/5</span>
    </span>
  );
}

export function formatDate(d: Date | string, withTime = false) {
  const date = typeof d === "string" ? new Date(d.length === 10 ? `${d}T00:00:00` : d) : d;
  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
  });
}

export function timeAgo(d: Date) {
  const s = Math.round((Date.now() - d.getTime()) / 1000);
  if (s < 60) return "just now";
  const m = Math.round(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h}h ago`;
  const days = Math.round(h / 24);
  if (days < 30) return `${days}d ago`;
  return formatDate(d);
}
