"use server";

import { z } from "zod";
import { inquiryRepo } from "@/lib/db";
import { INQUIRY_KINDS } from "@/lib/db/content-entities";
import { LOCALES } from "@/lib/i18n/config";

export type InquiryState = { ok?: boolean; error?: "invalid" | "server"; fields?: Record<string, string> } | undefined;

const text = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((v) => (v ? v : null));

const schema = z.object({
  kind: z.enum(INQUIRY_KINDS).default("contact"),
  name: z.string().trim().min(2).max(120),
  company: text(160),
  email: z.email().max(160),
  phone: text(40),
  country: text(80),
  destination: text(120),
  volume: text(80),
  message: text(4000),
  lots: z
    .string()
    .optional()
    .transform((v) =>
      (v ?? "")
        .split(",")
        .map((s) => s.trim())
        .filter((s) => /^[A-Za-z0-9-]{2,40}$/.test(s))
        .slice(0, 30),
    ),
  locale: z.enum(LOCALES).default("en"),
  // Honeypot: real visitors never see or fill this.
  website: z.string().max(0).optional(),
});

export async function submitInquiry(_: InquiryState, form: FormData): Promise<InquiryState> {
  const raw = Object.fromEntries([...form.entries()].map(([k, v]) => [k, typeof v === "string" ? v : ""]));
  const parsed = schema.safeParse(raw);
  if (!parsed.success) return { error: "invalid", fields: raw };

  const { website, ...data } = parsed.data;
  if (website) return { ok: true };

  try {
    const repo = await inquiryRepo();
    const saved = await repo.save(repo.create({ ...data, status: "new" }));
    await notifyTeam(saved.id, data).catch((e) => console.error("[inquiry] email failed", e));
    return { ok: true };
  } catch (e) {
    console.error("[inquiry] save failed", e);
    return { error: "server", fields: raw };
  }
}

/** Optional email alert via Resend's HTTP API (no SDK). Set RESEND_API_KEY and INQUIRY_NOTIFY_TO. */
async function notifyTeam(id: string, d: z.infer<typeof schema>) {
  const key = process.env.RESEND_API_KEY;
  const to = process.env.INQUIRY_NOTIFY_TO;
  if (!key || !to) return;
  const from = process.env.INQUIRY_NOTIFY_FROM ?? "Eset Coffee <onboarding@resend.dev>";
  const esc = (s: string | null | undefined) =>
    (s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
  const rows: [string, string | null][] = [
    ["Type", d.kind],
    ["Name", d.name],
    ["Company", d.company],
    ["Email", d.email],
    ["Phone", d.phone],
    ["Country", d.country],
    ["Destination", d.destination],
    ["Volume", d.volume],
    ["Lots", d.lots.join(", ") || null],
    ["Language", d.locale],
  ];
  const site = process.env.NEXT_PUBLIC_SITE_URL ?? "";
  const html = `<h2>New ${esc(d.kind)} request</h2><table>${rows
    .filter(([, v]) => v)
    .map(([k, v]) => `<tr><td style="color:#6b7a74;padding:4px 16px 4px 0">${k}</td><td>${esc(v)}</td></tr>`)
    .join("")}</table>${d.message ? `<p style="white-space:pre-wrap">${esc(d.message)}</p>` : ""}${
    site ? `<p><a href="${site}/admin/inquiries/${id}">Open in admin</a></p>` : ""
  }`;
  await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from, to: to.split(","), reply_to: d.email, subject: `[Eset] ${d.kind}: ${d.name}${d.company ? ` · ${d.company}` : ""}`, html }),
  });
}
