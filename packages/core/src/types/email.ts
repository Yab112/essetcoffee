// Email marketing: who is on the list, the campaigns sent to them, and one
// row per (campaign, recipient) that doubles as the send queue. The queue
// lives in Postgres so a restart or redeploy simply picks up where it stopped.

export const SUBSCRIBER_STATUSES = ["pending", "active", "unsubscribed", "bounced"] as const;
export type SubscriberStatus = (typeof SUBSCRIBER_STATUSES)[number];

export const SUBSCRIBER_SOURCES = ["footer", "inquiry", "import", "admin"] as const;
export type SubscriberSource = (typeof SUBSCRIBER_SOURCES)[number];

export interface Subscriber {
  id: string;
  /** Lower-cased. */
  email: string;
  name: string | null;
  company: string | null;
  country: string | null;
  locale: string;
  source: string;
  status: SubscriberStatus;
  tags: string[];
  /** sha256 of the double opt-in token in the confirmation link. */
  confirmTokenHash: string | null;
  confirmSentAt: Date | null;
  confirmedAt: Date | null;
  unsubscribedAt: Date | null;
  bouncedAt: Date | null;
  /** Where consent came from: "footer form", "inquiry form", "CSV import by …". */
  consentNote: string | null;
  lastSentAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export const CAMPAIGN_STATUSES = ["draft", "scheduled", "sending", "sent", "cancelled"] as const;
export type CampaignStatus = (typeof CAMPAIGN_STATUSES)[number];

export type CampaignStats = {
  total: number;
  sent: number;
  failed: number;
  /** Not sent because email isn't configured (development). */
  logged: number;
  opened: number;
  clicked: number;
};

export const EMPTY_STATS: CampaignStats = { total: 0, sent: 0, failed: 0, logged: 0, opened: 0, clicked: 0 };

export interface Campaign {
  id: string;
  /** Internal name, shown in the admin only. */
  name: string;
  subject: string;
  preheader: string;
  /** Email body as blocks (see src/lib/email/blocks.ts). */
  blocks: unknown[];
  /** Language of the email (text direction, footer). */
  locale: string;
  /** Audience: subscribers with any/all of these tags; empty = everyone active. */
  audienceTags: string[];
  audienceMatch: "any" | "all";
  /** Only subscribers with these site languages; empty = every language. */
  audienceLocales: string[];
  /** Count opens and clicks (timestamps only, no IP or device). */
  tracking: boolean;
  status: CampaignStatus;
  scheduledAt: Date | null;
  startedAt: Date | null;
  finishedAt: Date | null;
  stats: CampaignStats;
  createdById: string | null;
  createdByName: string | null;
  sentById: string | null;
  sentByName: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export const SEND_STATUSES = ["queued", "sent", "failed", "logged", "skipped"] as const;
export type SendStatus = (typeof SEND_STATUSES)[number];

export interface CampaignSend {
  id: string;
  campaignId: string;
  subscriberId: string;
  email: string;
  status: SendStatus;
  attempts: number;
  error: string | null;
  providerId: string | null;
  /** Set while a worker holds the row; stale locks are taken over. */
  lockedAt: Date | null;
  sentAt: Date | null;
  openedAt: Date | null;
  clickedAt: Date | null;
  createdAt: Date;
}
