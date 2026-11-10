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
