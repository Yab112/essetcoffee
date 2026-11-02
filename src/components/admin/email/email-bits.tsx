import { StatusBadge, type Tone } from "@/components/admin/kit";

export const CAMPAIGN_STATUS: Record<string, { label: string; tone: Tone }> = {
  draft: { label: "Draft", tone: "neutral" },
  scheduled: { label: "Scheduled", tone: "info" },
  sending: { label: "Sending", tone: "warning" },
  sent: { label: "Sent", tone: "good" },
  cancelled: { label: "Stopped", tone: "critical" },
};

export const SUBSCRIBER_STATUS: Record<string, { label: string; tone: Tone }> = {
  pending: { label: "Waiting for them to confirm", tone: "info" },
  active: { label: "Subscribed", tone: "good" },
  unsubscribed: { label: "Unsubscribed", tone: "neutral" },
  bounced: { label: "Bounced", tone: "critical" },
};

export function CampaignStatusBadge({ status, waiting }: { status: string; waiting?: boolean }) {
  if (waiting && status === "draft") return <StatusBadge tone="warning">Waiting for approval</StatusBadge>;
  const s = CAMPAIGN_STATUS[status] ?? { label: status, tone: "neutral" as Tone };
  return <StatusBadge tone={s.tone}>{s.label}</StatusBadge>;
}

export function SubscriberStatusBadge({ status }: { status: string }) {
  const s = SUBSCRIBER_STATUS[status] ?? { label: status, tone: "neutral" as Tone };
  return <StatusBadge tone={s.tone}>{s.label}</StatusBadge>;
}

export const pct = (n: number, of: number) => (of > 0 ? `${Math.round((n / of) * 100)}%` : "—");
