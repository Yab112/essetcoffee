import "server-only";
import { getDb } from "@/lib/db";
import { mailTransport, sendingAccount } from "@/lib/mail";

// Gmail's daily sending limit, counted over a rolling 24 hours. A consumer
// Gmail account may send to about 500 recipients a day, Google Workspace about
// 2,000; going over locks the account for up to a day. So:
//
//   limit     MAIL_DAILY_LIMIT, default 450 for a gmail.com account, else 1,800
//   reserve   ~10% of it is kept for transactional mail (buyer confirmations,
//             invites, password resets), which is never held back
//   campaign  may use limit − reserve, minus what campaigns sent in the last
//             24 h, minus any transactional mail beyond the reserve
//
// Campaign sends are counted from email_campaign_sends.sent_at, transactional
// mail from email_mail_log (written by src/lib/mail.ts). When the campaign
// share is used up the queue simply stops; the cron run picks it up again as
// the 24-hour window moves on.

export function dailyLimit(): number | null {
  const n = Number(process.env.MAIL_DAILY_LIMIT);
  if (Number.isFinite(n) && n > 0) return Math.floor(n);
  if (mailTransport() === "none") return null;
  return /@(gmail|googlemail)\.com$/i.test(sendingAccount().trim()) ? 450 : 1800;
}

export type Quota = {
  limit: number;
  reserve: number;
  campaign24h: number;
  transactional24h: number;
  /** How many campaign emails may still go out now. */
  campaignRemaining: number;
};

/** The current state of the daily limit, or null when there is none (email not set up). */
export async function dailyQuota(): Promise<Quota | null> {
  const limit = dailyLimit();
  if (limit == null) return null;
  const reserve = Math.max(1, Math.ceil(limit * 0.1));
  const [r] = await (await getDb()).query(
    `SELECT (SELECT count(*)::int FROM email_campaign_sends WHERE status = 'sent' AND sent_at > now() - interval '24 hours') AS campaign,
            (SELECT COALESCE(sum(recipients), 0)::int FROM email_mail_log WHERE sent_at > now() - interval '24 hours') AS transactional`,
  );
  const campaign24h = (r?.campaign as number) ?? 0;
  const transactional24h = (r?.transactional as number) ?? 0;
  const campaignRemaining = Math.max(0, limit - campaign24h - Math.max(reserve, transactional24h));
  return { limit, reserve, campaign24h, transactional24h, campaignRemaining };
}
