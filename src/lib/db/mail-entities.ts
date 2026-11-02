import { EntitySchema } from "typeorm";

// One row per transactional email that a real transport accepted (buyer
// confirmations, invites, password resets, alerts, test sends). Campaign mail
// is already recorded per recipient in email_campaign_sends. Together they are
// what the Gmail daily sending limit is counted against (see
// src/lib/email/quota.ts). Rows older than a couple of days are pruned.

export interface MailLog {
  id: string;
  /** Number of recipients (Gmail counts recipients, not messages). */
  recipients: number;
  sentAt: Date;
}

export const MailLogEntity = new EntitySchema<MailLog>({
  name: "MailLog",
  tableName: "email_mail_log",
  columns: {
    id: { type: "uuid", primary: true, generated: "uuid" },
    recipients: { type: "smallint", default: 1 },
    sentAt: { type: "timestamptz", name: "sent_at", default: () => "now()" },
  },
  indices: [{ name: "idx_email_mail_log_sent", columns: ["sentAt"] }],
});
