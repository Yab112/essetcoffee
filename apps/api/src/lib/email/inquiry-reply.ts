import { inquiryRepo } from "@api/lib/db";
import type { Inquiry } from "@api/lib/db/content-entities";
import { getDictionary } from "@api/lib/i18n";
import { isLocale, type Locale } from "@eset/shared/i18n/config";
import { buildConfirmation, plain, type InquiryLike } from "@api/lib/inquiry/confirmation";
import { deliver, defaultFrom } from "@api/lib/mail";
import type { Block } from "@eset/shared/email/blocks";
import { baseContext, emailBaseUrl } from "@api/lib/email/context";
import { renderEmail } from "@eset/shared/email/render";
import { richFromLegacy } from "@eset/shared/email/rich";

// The automatic "we received your request" email a buyer gets right after
// sending a request. One version per request type (samples, price offer,
// question, call), branded like campaigns, in the buyer's language, with the
// wording editable in the admin (Page text → Request confirmation email).
// It is a transactional reply, so it has no unsubscribe link.

export async function sendInquiryReply(inq: InquiryLike): Promise<Inquiry["replyStatus"]> {
  const locale: Locale = isLocale(inq.locale) ? inq.locale : "en";
  const [t, ctx] = await Promise.all([getDictionary(locale), baseContext(locale)]);
  const r = t.inquiryReply;
  const c = await buildConfirmation(inq, locale, t, ctx.siteName);
  const fill = (s: string) => s.replaceAll("{site}", ctx.siteName);
  const base = emailBaseUrl();
  const bullets = (xs: string[]) => xs.map((x) => `- ${x}`).join("\n");

  const blocks: Block[] = [
    { type: "heading", text: c.heading, size: "lg" },
    { type: "text", text: richFromLegacy(c.body) },
  ];
  if (c.lots.length)
    blocks.push({
      type: "text",
      text: richFromLegacy(`**${r.lotsTitle}**\n\n${bullets(c.lots.map((l) => (l.name && l.slug ? `[${l.name}](${base}/${locale}/coffees/${l.slug}) · ${l.code}` : l.code)))}`),
    });
  if (c.facts.length) blocks.push({ type: "text", text: richFromLegacy(`**${r.summaryTitle}**\n\n${bullets(c.facts.map(([k, v]) => `${k}: ${v}`))}`) });
  if (c.address.length) blocks.push({ type: "text", text: richFromLegacy(`**${r.addressTitle}**\n\n${c.address.join("\n")}`) });
  if (c.question) {
    // Plain text in, converted to the renderer's rich-text format.
    const msg = c.question.message.slice(0, 1500);
    blocks.push({ type: "text", text: richFromLegacy(`**${r.questionTitle}**\n\n${r.labels.subject}: ${c.question.subject}${msg ? `\n\n${msg}` : ""}`) });
  }
  blocks.push(
    { type: "button", label: r.button, url: `${base}/${locale}/coffees`, style: "solid" },
    { type: "divider" },
    { type: "text", text: richFromLegacy(`${fill(r.reply)}\n\n${fill(r.signoff)}`) },
  );

  const recipient = { name: plain(inq.name), company: inq.company ?? "", email: inq.email };
  const { html, text } = renderEmail({ subject: c.subject, preheader: c.preheader, blocks }, { ...ctx, recipient });
  const replyTo = process.env.MAIL_REPLY_TO || process.env.INQUIRY_NOTIFY_TO?.split(",")[0]?.trim() || undefined;

  const res = await deliver({ from: await defaultFrom(), to: inq.email, replyTo, subject: c.subject, html, text });
  const status = res.status;
  await (await inquiryRepo()).update({ id: inq.id }, { replyStatus: status, replySentAt: status === "failed" ? null : new Date() });
  if (status === "failed") console.error("[inquiry] confirmation email failed", res.error);
  return status;
}
