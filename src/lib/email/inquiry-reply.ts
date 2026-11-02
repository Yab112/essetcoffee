import "server-only";
import { In } from "typeorm";
import { coffeeRepo, inquiryRepo } from "@/lib/db";
import type { Inquiry } from "@/lib/db/content-entities";
import { getDictionary } from "@/lib/i18n";
import { isLocale, type Locale } from "@/lib/i18n/config";
import { deliver, defaultFrom } from "@/lib/mail";
import type { Block } from "./blocks";
import { baseContext, emailBaseUrl } from "./context";
import { renderEmail } from "./render";
import { richFromLegacy } from "./rich";

// The automatic "we received your request" email a buyer gets right after
// sending the request form. Branded like campaigns, in the buyer's language,
// with the wording editable in the admin (Page text → Request confirmation
// email). It is a transactional reply, so it has no unsubscribe link.

/** Strip characters the text renderer treats as formatting, from buyer-typed values. */
const plain = (s: string) => s.replace(/[*_[\]()`]/g, "").trim();

type Buyer = Pick<Inquiry, "id" | "name" | "company" | "email" | "phone" | "destination" | "volume" | "lots" | "locale">;

export async function sendInquiryReply(inq: Buyer): Promise<Inquiry["replyStatus"]> {
  const locale: Locale = isLocale(inq.locale) ? inq.locale : "en";
  const [t, ctx] = await Promise.all([getDictionary(locale), baseContext(locale)]);
  const r = t.inquiryReply;
  const firstName = plain(inq.name).split(/\s+/)[0] || plain(inq.name);
  const fill = (s: string) => s.replaceAll("{name}", firstName).replaceAll("{site}", ctx.siteName);
  const base = emailBaseUrl();

  const lots = inq.lots.length ? await (await coffeeRepo()).find({ where: { lotCode: In(inq.lots) } }) : [];
  const lotLines = inq.lots.map((code) => {
    const c = lots.find((x) => x.lotCode === code);
    if (!c) return `- ${plain(code)}`;
    const name = plain(c.name?.[locale] || c.name?.en || code);
    return `- [${name}](${base}/${locale}/coffees/${c.slug}) · ${plain(code)}`;
  });
  const details = (
    [
      [r.labels.volume, inq.volume],
      [r.labels.destination, inq.destination],
      [r.labels.phone, inq.phone],
    ] as const
  )
    .filter(([, v]) => v)
    .map(([k, v]) => `- ${k}: ${plain(v!)}`);

  const blocks: Block[] = [
    { type: "heading", text: fill(r.heading), size: "lg" },
    { type: "text", text: richFromLegacy(fill(r.body)) },
  ];
  if (lotLines.length) blocks.push({ type: "text", text: richFromLegacy(`**${r.lotsTitle}**\n\n${lotLines.join("\n")}`) });
  if (details.length) blocks.push({ type: "text", text: richFromLegacy(`**${r.summaryTitle}**\n\n${details.join("\n")}`) });
  blocks.push(
    { type: "button", label: r.button, url: `${base}/${locale}/coffees`, style: "solid" },
    { type: "divider" },
    { type: "text", text: richFromLegacy(`${fill(r.reply)}\n\n${fill(r.signoff)}`) },
  );

  const recipient = { name: plain(inq.name), company: inq.company ?? "", email: inq.email };
  const { html, text } = renderEmail({ subject: fill(r.subject), preheader: fill(r.preheader), blocks }, { ...ctx, recipient });
  const replyTo = process.env.MAIL_REPLY_TO || process.env.INQUIRY_NOTIFY_TO?.split(",")[0]?.trim() || undefined;

  const res = await deliver({ from: await defaultFrom(), to: inq.email, replyTo, subject: fill(r.subject), html, text });
  const status = res.status;
  await (await inquiryRepo()).update({ id: inq.id }, { replyStatus: status, replySentAt: status === "failed" ? null : new Date() });
  if (status === "failed") console.error("[inquiry] confirmation email failed", res.error);
  return status;
}
