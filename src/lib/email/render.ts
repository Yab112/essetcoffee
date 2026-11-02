import type { Block } from "./blocks";

// Renders blocks to an email: HTML that survives real inboxes (tables, inline
// styles, no web fonts required, 600 px column, bulletproof buttons, a hidden
// preheader, light/dark colour schemes) plus a plain-text part.
//
// Pure and dependency-free so the admin editor can render the live preview in
// the browser with exactly the code that sends.

export type EmailFooterCopy = {
  /** "You’re receiving this because you subscribed at {site}." */
  reason: string;
  unsubscribe: string;
  /** Label for the link to the website. */
  visit: string;
};

export type RenderContext = {
  siteName: string;
  siteUrl: string;
  /** Absolute logo URL, or null to show the name as text. */
  logoUrl: string | null;
  logoWidth: number;
  logoHeight: number;
  /** "mono" logos are white artwork: shown on the green header band. */
  logoStyle: "mono" | "original";
  /** Postal address for the footer (required for marketing email in many countries). */
  address: string;
  social?: { label: string; url: string }[];
  locale: string;
  dir: "ltr" | "rtl";
  footer: EmailFooterCopy;
  /** Absolute one-click unsubscribe URL (omit for transactional mail). */
  unsubscribeUrl?: string;
  /** Rewrites links for click counting. */
  wrapLink?: (url: string) => string;
  /** 1×1 open pixel URL. */
  openPixelUrl?: string;
  recipient?: { name?: string | null; company?: string | null; email?: string | null };
};

export type RenderInput = { subject: string; preheader: string; blocks: Block[] };

// Brand palette (matches the website: forest, paper, sun, ink).
const C = {
  forest: "#124234",
  forestDeep: "#071d17",
  forestSoft: "#93b5a7",
  paper: "#f5f0e7",
  card: "#fffdf8",
  mist: "#ece5d7",
  line: "#d9d0bf",
  ink: "#15201b",
  inkSoft: "#46504a",
  inkMute: "#7a7d72",
  sun: "#b5843a",
};

const SERIF = "Georgia, 'Iowan Old Style', 'Times New Roman', Times, serif";
const SANS = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, 'Noto Sans', 'Noto Sans Ethiopic', 'PingFang SC', 'Microsoft YaHei', sans-serif";

// ---------- Text helpers ----------

export const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

const SAFE_URL = /^(https?:\/\/|mailto:|tel:)/i;
const safeUrl = (u: string) => (SAFE_URL.test(u.trim()) ? u.trim() : "");

/** {{name}}, {{name|fallback}}, {{company}}, {{email}}. */
export function mergeTags(s: string, r: RenderContext["recipient"]) {
  return s.replace(/\{\{\s*(name|first_name|company|email)\s*(?:\|([^}]*))?\}\}/g, (_, key: string, fallback?: string) => {
    const v =
      key === "name" ? r?.name : key === "first_name" ? r?.name?.split(/\s+/)[0] : key === "company" ? r?.company : r?.email;
    return (v ?? "").trim() || (fallback ?? "").trim();
  });
}

type Inline = { html: string; text: string };

/** **bold**, *italic*, [label](url) on already-merged text. */
function inline(src: string, ctx: RenderContext, linkColor: string): Inline {
  let html = "";
  let text = "";
  const re = /\*\*([^*]+)\*\*|\*([^*]+)\*|\[([^\]]+)\]\(([^)\s]+)\)/g;
  let last = 0;
  for (const m of src.matchAll(re)) {
    html += escapeHtml(src.slice(last, m.index));
    text += src.slice(last, m.index);
    if (m[1]) {
      html += `<strong style="font-weight:700;">${escapeHtml(m[1])}</strong>`;
      text += m[1];
    } else if (m[2]) {
      html += `<em>${escapeHtml(m[2])}</em>`;
      text += m[2];
    } else {
      const u = safeUrl(m[4]);
      if (u) {
        html += `<a href="${escapeHtml(link(u, ctx))}" style="color:${linkColor};text-decoration:underline;">${escapeHtml(m[3])}</a>`;
        text += `${m[3]} (${u})`;
      } else {
        html += escapeHtml(m[3]);
        text += m[3];
      }
    }
    last = m.index + m[0].length;
  }
  html += escapeHtml(src.slice(last));
  text += src.slice(last);
  return { html, text };
}

const link = (u: string, ctx: RenderContext) => (ctx.wrapLink && /^https?:/i.test(u) ? ctx.wrapLink(u) : u);

// ---------- Blocks ----------

const pad = (inner: string, top = 0, bottom = 24) =>
  `<tr><td class="px" style="padding:${top}px 48px ${bottom}px 48px;">${inner}</td></tr>`;

function renderBlock(b: Block, ctx: RenderContext): Inline {
  const m = (s: string) => mergeTags(s, ctx.recipient);
  const align = ctx.dir === "rtl" ? "right" : "left";
  switch (b.type) {
    case "heading": {
      const size = b.size === "xl" ? 34 : b.size === "lg" ? 26 : 20;
      const t = m(b.text);
      if (!t.trim()) return { html: "", text: "" };
      return {
        html: pad(
          `<h${b.size === "xl" ? 1 : 2} class="tx-strong" style="margin:0;font-family:${SERIF};font-size:${size}px;line-height:1.18;font-weight:400;color:${C.forestDeep};letter-spacing:-0.2px;">${escapeHtml(t)}</h${b.size === "xl" ? 1 : 2}>`,
          0,
          b.size === "xl" ? 20 : 14,
        ),
        text: `${t}\n${"=".repeat(Math.min(t.length, 60))}`,
      };
    }
    case "text": {
      const src = m(b.text).replace(/\r\n/g, "\n").trim();
      if (!src) return { html: "", text: "" };
      const htmlParts: string[] = [];
      const textParts: string[] = [];
      for (const para of src.split(/\n{2,}/)) {
        const lines = para.split("\n");
        if (lines.every((l) => /^\s*[-•]\s+/.test(l))) {
          const items = lines.map((l) => inline(l.replace(/^\s*[-•]\s+/, ""), ctx, C.forest));
          htmlParts.push(
            `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 16px 0;">${items
              .map(
                (i) =>
                  `<tr><td valign="top" style="padding:0 10px 6px 0;font-family:${SANS};font-size:16px;line-height:1.6;color:${C.sun};">&#9679;</td><td class="tx" style="padding:0 0 6px 0;font-family:${SANS};font-size:16px;line-height:1.6;color:${C.inkSoft};">${i.html}</td></tr>`,
              )
              .join("")}</table>`,
          );
          textParts.push(items.map((i) => `  - ${i.text}`).join("\n"));
        } else {
          const parts = lines.map((l) => inline(l, ctx, C.forest));
          htmlParts.push(
            `<p class="tx" style="margin:0 0 16px 0;font-family:${SANS};font-size:16px;line-height:1.65;color:${C.inkSoft};text-align:${align};">${parts.map((p) => p.html).join("<br>")}</p>`,
          );
          textParts.push(parts.map((p) => p.text).join("\n"));
        }
      }
      return { html: pad(htmlParts.join(""), 0, 8), text: textParts.join("\n\n") };
    }
    case "image": {
      const src = safeUrl(b.src);
      if (!src) return { html: "", text: "" };
      const img = `<img src="${escapeHtml(src)}" width="504" alt="${escapeHtml(m(b.alt))}" style="display:block;width:100%;max-width:504px;height:auto;border:0;outline:none;text-decoration:none;background:${C.mist};">`;
      const href = safeUrl(b.href);
      const cap = b.caption.trim()
        ? `<p class="tx-mute" style="margin:10px 0 0 0;font-family:${SANS};font-size:13px;line-height:1.5;color:${C.inkMute};">${inline(m(b.caption), ctx, C.inkMute).html}</p>`
        : "";
      return {
        html: pad(`${href ? `<a href="${escapeHtml(link(href, ctx))}" style="text-decoration:none;">${img}</a>` : img}${cap}`, 4, 24),
        text: b.caption ? `[${m(b.alt) || "Image"}] ${m(b.caption)}` : "",
      };
    }
    case "button": {
      const href = safeUrl(b.url);
      const label = m(b.label).trim();
      if (!href || !label) return { html: "", text: "" };
      return { html: pad(button(label, link(href, ctx), b.style), 8, 28), text: `${label}: ${href}` };
    }
    case "coffee": {
      const href = safeUrl(b.url);
      const img = safeUrl(b.image);
      const facts = b.facts.filter((f) => f.label.trim() || f.value.trim());
      const factCells = facts
        .map(
          (f) =>
            `<td valign="top" style="padding:12px 16px 0 0;"><div class="tx-mute" style="font-family:${SANS};font-size:11px;line-height:1.4;letter-spacing:1px;text-transform:uppercase;color:${C.inkMute};">${escapeHtml(f.label)}</div><div class="tx-strong" style="font-family:${SERIF};font-size:18px;line-height:1.3;color:${C.forestDeep};">${escapeHtml(f.value)}</div></td>`,
        )
        .join("");
      const inner = `
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" class="card" style="background:${C.paper};border:1px solid ${C.line};">
  ${img ? `<tr><td style="padding:0;">${href ? `<a href="${escapeHtml(link(href, ctx))}">` : ""}<img src="${escapeHtml(img)}" width="502" alt="${escapeHtml(m(b.title))}" style="display:block;width:100%;max-width:502px;height:auto;border:0;background:${C.mist};">${href ? "</a>" : ""}</td></tr>` : ""}
  <tr><td style="padding:22px 24px 24px 24px;text-align:${align};">
    ${b.eyebrow.trim() ? `<div style="font-family:${SANS};font-size:11px;line-height:1.4;letter-spacing:1.6px;text-transform:uppercase;color:${C.sun};font-weight:700;">${escapeHtml(m(b.eyebrow))}</div>` : ""}
    ${b.title.trim() ? `<div class="tx-strong" style="margin-top:6px;font-family:${SERIF};font-size:24px;line-height:1.2;color:${C.forestDeep};">${escapeHtml(m(b.title))}</div>` : ""}
    ${b.notes.trim() ? `<div style="margin-top:8px;font-family:${SERIF};font-style:italic;font-size:17px;line-height:1.45;color:${C.forest};" class="tx-accent">${escapeHtml(m(b.notes))}</div>` : ""}
    ${b.body.trim() ? `<div class="tx" style="margin-top:10px;font-family:${SANS};font-size:15px;line-height:1.6;color:${C.inkSoft};">${inline(m(b.body), ctx, C.forest).html}</div>` : ""}
    ${factCells ? `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin-top:4px;"><tr>${factCells}</tr></table>` : ""}
    ${href && b.cta.trim() ? `<div style="margin-top:20px;">${button(m(b.cta), link(href, ctx), "outline")}</div>` : ""}
  </td></tr>
</table>`;
      const text = [
        m(b.eyebrow),
        m(b.title).toUpperCase(),
        m(b.notes),
        m(b.body),
        facts.map((f) => `${f.label}: ${f.value}`).join(" · "),
        href ? `${m(b.cta) || "More"}: ${href}` : "",
      ]
        .filter((x) => x.trim())
        .join("\n");
      return { html: pad(inner, 4, 24), text };
    }
    case "quote": {
      if (!b.text.trim()) return { html: "", text: "" };
      return {
        html: pad(
          `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td style="border-${ctx.dir === "rtl" ? "right" : "left"}:3px solid ${C.sun};padding:4px 20px;">
<p class="tx-strong" style="margin:0;font-family:${SERIF};font-style:italic;font-size:21px;line-height:1.45;color:${C.forestDeep};">“${inline(m(b.text), ctx, C.forest).html}”</p>
${b.cite.trim() ? `<p class="tx-mute" style="margin:10px 0 0 0;font-family:${SANS};font-size:13px;line-height:1.5;color:${C.inkMute};">${escapeHtml(m(b.cite))}</p>` : ""}
</td></tr></table>`,
          4,
          28,
        ),
        text: `“${m(b.text)}”${b.cite ? `\n  — ${m(b.cite)}` : ""}`,
      };
    }
    case "facts": {
      const items = b.items.filter((i) => i.value.trim() || i.label.trim());
      if (!items.length) return { html: "", text: "" };
      const w = Math.floor(100 / items.length);
      return {
        html: pad(
          `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-top:1px solid ${C.line};border-bottom:1px solid ${C.line};"><tr>${items
            .map(
              (i) =>
                `<td class="stack" width="${w}%" valign="top" style="padding:18px 8px 18px 0;text-align:${align};"><div class="tx-strong" style="font-family:${SERIF};font-size:30px;line-height:1.1;color:${C.forest};">${escapeHtml(m(i.value))}</div><div class="tx-mute" style="margin-top:6px;font-family:${SANS};font-size:12px;line-height:1.4;color:${C.inkMute};">${escapeHtml(m(i.label))}</div></td>`,
            )
            .join("")}</tr></table>`,
          4,
          28,
        ),
        text: items.map((i) => `${i.value} ${i.label}`).join("\n"),
      };
    }
    case "divider":
      return {
        html: pad(`<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td class="rule" style="border-top:1px solid ${C.line};font-size:0;line-height:0;height:1px;">&nbsp;</td></tr></table>`, 8, 28),
        text: "———",
      };
    case "spacer": {
      const h = b.size === "sm" ? 8 : b.size === "md" ? 20 : 40;
      return { html: `<tr><td style="height:${h}px;font-size:0;line-height:0;">&nbsp;</td></tr>`, text: "" };
    }
  }
}

function button(label: string, href: string, style: "solid" | "outline") {
  const solid = style === "solid";
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="border-collapse:separate;"><tr><td align="center" bgcolor="${solid ? C.forest : "transparent"}" class="${solid ? "btn" : "btn-o"}" style="border-radius:2px;background:${solid ? C.forest : "transparent"};border:1.5px solid ${C.forest};">
<a href="${escapeHtml(href)}" target="_blank" style="display:inline-block;padding:14px 30px;font-family:${SANS};font-size:15px;line-height:1.2;font-weight:600;color:${solid ? C.paper : C.forest};text-decoration:none;border-radius:2px;" class="${solid ? "btn-t" : "btn-ot"}">${escapeHtml(label)}&nbsp;&rarr;</a>
</td></tr></table>`;
}

// ---------- Document ----------

export function renderEmail(input: RenderInput, ctx: RenderContext): { html: string; text: string } {
  const parts = input.blocks.map((b) => renderBlock(b, ctx));
  const body = parts.map((p) => p.html).join("\n");
  const subject = mergeTags(input.subject, ctx.recipient);
  const preheader = mergeTags(input.preheader, ctx.recipient);
  const siteHost = ctx.siteUrl.replace(/^https?:\/\//, "").split("/")[0].replace(/^www\./, "");
  const reason = ctx.footer.reason.replace("{site}", siteHost);
  const align = ctx.dir === "rtl" ? "right" : "left";

  const logoH = 44;
  const logoW = Math.round((ctx.logoWidth / (ctx.logoHeight || 1)) * logoH) || 116;
  const logo = ctx.logoUrl
    ? `<img src="${escapeHtml(ctx.logoUrl)}" width="${logoW}" height="${logoH}" alt="${escapeHtml(ctx.siteName)}" style="display:block;border:0;width:${logoW}px;height:${logoH}px;font-family:${SERIF};font-size:22px;color:${ctx.logoStyle === "mono" ? C.paper : C.forestDeep};">`
    : `<span style="font-family:${SERIF};font-size:24px;color:${ctx.logoStyle === "mono" ? C.paper : C.forestDeep};">${escapeHtml(ctx.siteName)}</span>`;
  const headerBg = ctx.logoStyle === "mono" ? C.forest : C.card;

  const social = (ctx.social ?? [])
    .filter((s) => safeUrl(s.url))
    .map((s) => `<a href="${escapeHtml(safeUrl(s.url))}" style="color:${C.paper};text-decoration:underline;">${escapeHtml(s.label)}</a>`)
    .join(" &nbsp;·&nbsp; ");

  // Hidden preheader, padded so clients don't pull body text into the preview line.
  const pre = preheader
    ? `<div style="display:none;max-height:0;overflow:hidden;mso-hide:all;font-size:1px;line-height:1px;color:${C.paper};opacity:0;">${escapeHtml(preheader)}${"&#847;&zwnj;&nbsp;".repeat(60)}</div>`
    : "";

  const html = `<!doctype html>
<html lang="${escapeHtml(ctx.locale)}" dir="${ctx.dir}" xmlns="http://www.w3.org/1999/xhtml" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="X-UA-Compatible" content="IE=edge">
<meta name="x-apple-disable-message-reformatting">
<meta name="format-detection" content="telephone=no,address=no,email=no,date=no,url=no">
<meta name="color-scheme" content="light dark">
<meta name="supported-color-schemes" content="light dark">
<title>${escapeHtml(subject)}</title>
<!--[if mso]><noscript><xml><o:OfficeDocumentSettings><o:PixelsPerInch>96</o:PixelsPerInch></o:OfficeDocumentSettings></xml></noscript><![endif]-->
<style>
  :root { color-scheme: light dark; supported-color-schemes: light dark; }
  body { margin:0 !important; padding:0 !important; width:100% !important; -webkit-text-size-adjust:100%; -ms-text-size-adjust:100%; }
  table { border-collapse:collapse; mso-table-lspace:0pt; mso-table-rspace:0pt; }
  img { -ms-interpolation-mode:bicubic; }
  a[x-apple-data-detectors] { color:inherit !important; text-decoration:none !important; }
  @media screen and (max-width:620px) {
    .container { width:100% !important; }
    .px { padding-left:24px !important; padding-right:24px !important; }
    .stack { display:block !important; width:100% !important; }
  }
  @media (prefers-color-scheme: dark) {
    .bg-outer { background:#0b1512 !important; }
    .bg-card { background:#12211c !important; }
    .card { background:#182b24 !important; border-color:#2a3d35 !important; }
    .tx { color:#d9d3c6 !important; }
    .tx-strong { color:#f5f0e7 !important; }
    .tx-mute { color:#a3ab9f !important; }
    .tx-accent { color:#9fd0b9 !important; }
    .rule { border-color:#2a3d35 !important; }
    .btn { background:#e3c48f !important; border-color:#e3c48f !important; }
    .btn-t { color:#0b1512 !important; }
    .btn-o { border-color:#9fd0b9 !important; }
    .btn-ot { color:#9fd0b9 !important; }
  }
  [data-ogsc] .tx { color:#d9d3c6 !important; }
  [data-ogsc] .tx-strong { color:#f5f0e7 !important; }
  [data-ogsb] .bg-card { background:#12211c !important; }
</style>
</head>
<body class="bg-outer" style="margin:0;padding:0;background:${C.mist};">
${pre}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" class="bg-outer" style="background:${C.mist};">
<tr><td align="center" style="padding:32px 12px;">
  <!--[if mso]><table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0"><tr><td><![endif]-->
  <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" class="container" style="width:600px;max-width:600px;">
    <tr><td align="${align}" style="background:${headerBg};padding:28px 48px;" class="px">${ctx.siteUrl ? `<a href="${escapeHtml(link(ctx.siteUrl, ctx))}" style="text-decoration:none;">${logo}</a>` : logo}</td></tr>
    <tr><td style="background:${C.sun};height:3px;font-size:0;line-height:0;">&nbsp;</td></tr>
    <tr><td class="bg-card" style="background:${C.card};" dir="${ctx.dir}">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
        <tr><td style="height:40px;font-size:0;line-height:0;">&nbsp;</td></tr>
        ${body}
        <tr><td style="height:24px;font-size:0;line-height:0;">&nbsp;</td></tr>
      </table>
    </td></tr>
    <tr><td class="px" style="background:${C.forestDeep};padding:32px 48px;text-align:${align};" dir="${ctx.dir}">
      <div style="font-family:${SERIF};font-size:20px;line-height:1.3;color:${C.paper};">${escapeHtml(ctx.siteName)}</div>
      ${ctx.address ? `<div style="margin-top:8px;font-family:${SANS};font-size:12px;line-height:1.6;color:${C.forestSoft};">${escapeHtml(ctx.address).replace(/\n/g, "<br>")}</div>` : ""}
      ${social ? `<div style="margin-top:14px;font-family:${SANS};font-size:12px;line-height:1.6;color:${C.paper};">${social}</div>` : ""}
      <div style="margin-top:18px;font-family:${SANS};font-size:12px;line-height:1.6;color:${C.forestSoft};">
        ${ctx.unsubscribeUrl ? `${escapeHtml(reason)}<br>` : ""}
        <a href="${escapeHtml(link(ctx.siteUrl, ctx))}" style="color:${C.paper};text-decoration:underline;">${escapeHtml(ctx.footer.visit)}</a>
        ${ctx.unsubscribeUrl ? ` &nbsp;·&nbsp; <a href="${escapeHtml(ctx.unsubscribeUrl)}" style="color:${C.paper};text-decoration:underline;">${escapeHtml(ctx.footer.unsubscribe)}</a>` : ""}
      </div>
    </td></tr>
  </table>
  <!--[if mso]></td></tr></table><![endif]-->
</td></tr>
</table>
${ctx.openPixelUrl ? `<img src="${escapeHtml(ctx.openPixelUrl)}" width="1" height="1" alt="" style="display:block;width:1px;height:1px;border:0;opacity:0;">` : ""}
</body>
</html>`;

  const text = [
    parts
      .map((p) => p.text)
      .filter(Boolean)
      .join("\n\n"),
    "--",
    ctx.siteName,
    ctx.address,
    ctx.siteUrl,
    ctx.unsubscribeUrl ? `${reason}\n${ctx.footer.unsubscribe}: ${ctx.unsubscribeUrl}` : "",
  ]
    .filter(Boolean)
    .join("\n");

  return { html, text };
}
