import type { Tone } from "@/components/admin/kit";

export const STAFF_STATUS: Record<string, { label: string; tone: Tone }> = {
  active: { label: "Active", tone: "good" },
  invited: { label: "Invited", tone: "info" },
  disabled: { label: "Disabled", tone: "neutral" },
};

export const RISK_TONE: Record<string, Tone> = { low: "neutral", medium: "info", high: "warning", critical: "critical" };
