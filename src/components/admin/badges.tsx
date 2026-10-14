import { Star } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { STATUS_LABELS, type FeedbackStatus, type Sentiment } from "@/lib/validation";

const STATUS_STYLES: Record<FeedbackStatus, string> = {
  new: "bg-primary/10 text-primary border-primary/20",
  in_review: "bg-amber-500/10 text-amber-700 border-amber-500/25 dark:text-amber-400",
  resolved: "bg-emerald-500/10 text-emerald-700 border-emerald-500/25 dark:text-emerald-400",
  archived: "bg-muted text-muted-foreground",
};

export function StatusBadge({ status, className }: { status: FeedbackStatus; className?: string }) {
  return (
    <Badge variant="outline" className={cn("font-medium", STATUS_STYLES[status], className)}>
      {status === "new" && <span className="size-1.5 rounded-full bg-current" />}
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
      <span className={cn("size-2 rounded-full bg-current", SENTIMENT_STYLES[sentiment])} />
      {sentiment}
    </span>
  );
}

export function CategoryBadge({ category }: { category?: { name: string; color: string } | null }) {
  if (!category) return <span className="text-xs text-muted-foreground">—</span>;
  return (
    <Badge
      variant="outline"
      className="max-w-40 truncate font-medium"
      style={{
        color: category.color,
        borderColor: `${category.color}40`,
        backgroundColor: `${category.color}14`,
      }}
    >
      {category.name}
    </Badge>
  );
}

export function scoreTone(score: number) {
  if (score >= 4) return "text-positive";
  if (score >= 3) return "text-neutral";
  return "text-negative";
}

export function ScorePill({ score, className }: { score: number; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1 text-sm font-semibold tabular-nums", scoreTone(score), className)}>
      <Star className="size-3.5 fill-current" />
      {score.toFixed(1)}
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
