import { getBrand } from "@api/lib/content/brand";
import { getSiteName } from "@api/lib/content/site-name";
import { getSettings } from "@api/lib/data/site";
import { getDictionary } from "@api/lib/i18n";
import { isLocale, LOCALE_META, type Locale } from "@eset/shared/i18n/config";
import { SITE_URL } from "@eset/shared/i18n/paths";
import type { RenderContext } from "@eset/shared/email/render";
import { clickToken, openToken, unsubscribeToken } from "@api/lib/email/tokens";

// Everything the email template needs that comes from the database: the
// logo, the site name (both editable in the admin), the postal address and
// social links from Settings, and the footer text in the email's language.

/** Absolute base for links in emails (the public website address). */
export const emailBaseUrl = () => SITE_URL;

const SOCIAL_LABELS: Record<string, string> = { facebook: "Facebook", instagram: "Instagram", youtube: "YouTube", tiktok: "TikTok", linkedin: "LinkedIn" };

export type BaseContext = Omit<RenderContext, "recipient" | "unsubscribeUrl" | "wrapLink" | "openPixelUrl">;

export async function baseContext(locale: string): Promise<BaseContext> {
  const loc: Locale = isLocale(locale) ? locale : "en";
  const [brand, siteName, settings, t] = await Promise.all([getBrand(), getSiteName(loc), getSettings(), getDictionary(loc)]);
  const base = emailBaseUrl();
  const office = settings.contact.offices[0];
  const address = office ? [office.address, [office.city, office.country].filter(Boolean).join(", ")].filter(Boolean).join("\n") : "";
  return {
    siteName,
    siteUrl: `${base}/${loc}`,
    logoUrl: brand.logo ? (brand.logo.startsWith("http") ? brand.logo : `${base}${brand.logo.startsWith("/") ? "" : "/"}${brand.logo}`) : null,
    logoWidth: brand.logoWidth,
    logoHeight: brand.logoHeight,
    logoStyle: brand.style,
    address,
    social: Object.entries(settings.social)
      .filter(([, url]) => !!url)
      .map(([k, url]) => ({ label: SOCIAL_LABELS[k] ?? k, url: url as string })),
    locale: loc,
    dir: LOCALE_META[loc].dir,
    footer: { reason: t.newsletter.email.reason, unsubscribe: t.newsletter.email.unsubscribe, visit: t.newsletter.email.visit },
  };
}

/** Links for one recipient of one campaign. */
export function recipientLinks(opts: { locale: string; subscriberId: string; campaignId: string | null; sendId?: string; tracking?: boolean }) {
  const base = emailBaseUrl();
  // Tracking and one-click unsubscribe are answered by the API itself.
  const api = (process.env.API_PUBLIC_URL || base).replace(/\/$/, "");
  const token = unsubscribeToken(opts.subscriberId, opts.campaignId);
  const loc = isLocale(opts.locale) ? opts.locale : "en";
  const track = opts.tracking && opts.sendId;
  return {
    /** Page with a confirm button (what people click in the footer). */
    unsubscribePage: `${base}/${loc}/newsletter/unsubscribe?t=${encodeURIComponent(token)}`,
    /** RFC 8058 one-click endpoint for the List-Unsubscribe header. */
    unsubscribeOneClick: `${api}/email/unsubscribe?t=${encodeURIComponent(token)}`,
    wrapLink: track ? (url: string) => `${api}/email/c?t=${encodeURIComponent(clickToken(opts.sendId!, url))}` : undefined,
    openPixelUrl: track ? `${api}/email/o?t=${encodeURIComponent(openToken(opts.sendId!))}` : undefined,
  };
}

/** Headers every marketing email carries (Gmail and Yahoo require one-click unsubscribe for bulk senders). */
export function listHeaders(links: { unsubscribePage: string; unsubscribeOneClick: string }, campaignId?: string | null) {
  return {
    "List-Unsubscribe": `<${links.unsubscribeOneClick}>`,
    "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
    ...(campaignId ? { "X-Entity-Ref-ID": campaignId } : {}),
  };
}
