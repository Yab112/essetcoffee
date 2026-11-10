import { EntitySchema } from "typeorm";
import type { Subscriber, Campaign, CampaignSend } from "@eset/shared/types/email";
import { EMPTY_STATS } from "@eset/shared/types/email";
export * from "@eset/shared/types/email";

const uuidPk = { type: "uuid" as const, primary: true, generated: "uuid" as const };
const created = { type: "timestamptz" as const, createDate: true, name: "created_at" };
const updated = { type: "timestamptz" as const, updateDate: true, name: "updated_at" };
const when = (name: string) => ({ type: "timestamptz" as const, nullable: true, name });

export const SubscriberEntity = new EntitySchema<Subscriber>({
  name: "Subscriber",
  tableName: "email_subscribers",
  columns: {
    id: uuidPk,
    email: { type: "varchar", length: 200, unique: true },
    name: { type: "varchar", length: 120, nullable: true },
    company: { type: "varchar", length: 160, nullable: true },
    country: { type: "varchar", length: 80, nullable: true },
    locale: { type: "varchar", length: 2, default: "en" },
    source: { type: "varchar", length: 16, default: "footer" },
    status: { type: "varchar", length: 16, default: "pending" },
    tags: { type: "varchar", array: true, default: () => "'{}'" },
    confirmTokenHash: { type: "varchar", length: 64, nullable: true, unique: true, name: "confirm_token_hash" },
    confirmSentAt: when("confirm_sent_at"),
    confirmedAt: when("confirmed_at"),
    unsubscribedAt: when("unsubscribed_at"),
    bouncedAt: when("bounced_at"),
    consentNote: { type: "varchar", length: 200, nullable: true, name: "consent_note" },
    lastSentAt: when("last_sent_at"),
    createdAt: created,
    updatedAt: updated,
  },
  indices: [
    { name: "idx_email_subscribers_status", columns: ["status", "createdAt"] },
    { name: "idx_email_subscribers_locale", columns: ["locale"] },
  ],
});

export const CampaignEntity = new EntitySchema<Campaign>({
  name: "Campaign",
  tableName: "email_campaigns",
  columns: {
    id: uuidPk,
    name: { type: "varchar", length: 160 },
    subject: { type: "varchar", length: 200, default: "" },
    preheader: { type: "varchar", length: 200, default: "" },
    blocks: { type: "jsonb", default: () => "'[]'" },
    locale: { type: "varchar", length: 2, default: "en" },
    audienceTags: { type: "varchar", array: true, default: () => "'{}'", name: "audience_tags" },
    audienceMatch: { type: "varchar", length: 3, default: "any", name: "audience_match" },
    audienceLocales: { type: "varchar", array: true, default: () => "'{}'", name: "audience_locales" },
    tracking: { type: "boolean", default: true },
    status: { type: "varchar", length: 16, default: "draft" },
    scheduledAt: when("scheduled_at"),
    startedAt: when("started_at"),
    finishedAt: when("finished_at"),
    stats: { type: "jsonb", default: () => `'${JSON.stringify(EMPTY_STATS)}'` },
    createdById: { type: "uuid", nullable: true, name: "created_by_id" },
    createdByName: { type: "varchar", length: 120, nullable: true, name: "created_by_name" },
    sentById: { type: "uuid", nullable: true, name: "sent_by_id" },
    sentByName: { type: "varchar", length: 120, nullable: true, name: "sent_by_name" },
    createdAt: created,
    updatedAt: updated,
  },
  indices: [{ name: "idx_email_campaigns_status", columns: ["status", "scheduledAt"] }],
});

export const CampaignSendEntity = new EntitySchema<CampaignSend>({
  name: "CampaignSend",
  tableName: "email_campaign_sends",
  columns: {
    id: uuidPk,
    campaignId: { type: "uuid", name: "campaign_id" },
    subscriberId: { type: "uuid", name: "subscriber_id" },
    email: { type: "varchar", length: 200 },
    status: { type: "varchar", length: 12, default: "queued" },
    attempts: { type: "smallint", default: 0 },
    error: { type: "text", nullable: true },
    providerId: { type: "varchar", length: 200, nullable: true, name: "provider_id" },
    lockedAt: when("locked_at"),
    sentAt: when("sent_at"),
    openedAt: when("opened_at"),
    clickedAt: when("clicked_at"),
    createdAt: created,
  },
  uniques: [{ name: "uq_email_send_recipient", columns: ["campaignId", "subscriberId"] }],
  indices: [{ name: "idx_email_sends_queue", columns: ["campaignId", "status"] }],
});

/** A design a staff member saved from the builder to start new campaigns from. */
export interface EmailTemplate {
  id: string;
  name: string;
  description: string;
  subject: string;
  preheader: string;
  blocks: unknown[];
  createdById: string | null;
  createdByName: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export const EmailTemplateEntity = new EntitySchema<EmailTemplate>({
  name: "EmailTemplate",
  tableName: "email_templates",
  columns: {
    id: uuidPk,
    name: { type: "varchar", length: 120 },
    description: { type: "varchar", length: 240, default: "" },
    subject: { type: "varchar", length: 200, default: "" },
    preheader: { type: "varchar", length: 200, default: "" },
    blocks: { type: "jsonb", default: () => "'[]'" },
    createdById: { type: "uuid", nullable: true, name: "created_by_id" },
    createdByName: { type: "varchar", length: 120, nullable: true, name: "created_by_name" },
    createdAt: created,
    updatedAt: updated,
  },
});

/**
 * A named group of subscribers ("Buyers", "Middle East"). Membership is the
 * subscriber's `tags` array holding the group's key; this table gives the
 * group a readable name and lets staff create one before anyone is in it.
 */
export interface EmailGroup {
  /** The tag stored on subscribers, e.g. "middle-east". */
  key: string;
  label: string;
  createdAt: Date;
}

export const EmailGroupEntity = new EntitySchema<EmailGroup>({
  name: "EmailGroup",
  tableName: "email_groups",
  columns: {
    key: { type: "varchar", length: 40, primary: true },
    label: { type: "varchar", length: 60 },
    createdAt: created,
  },
});
