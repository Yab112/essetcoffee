import type { Background, Block, Look } from "./blocks";
import { isRichDoc, richIsEmpty, richToPlain, sanitizeRich, type MergeField, type RichDoc, type RichInline, type RichMark } from "./rich";

// Renders blocks to an email: HTML that survives real inboxes (tables, inline
// styles, no web fonts required, 600 px column, bulletproof buttons, a hidden
// preheader, light/dark colour schemes, right-to-left for Arabic) plus a
// plain-text part.
//
// Pure and dependency-free so the admin builder renders its canvas and
// previews in the browser with exactly the code that sends.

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
export const C = {
  forest: "#124234",
  forestDeep: "#071d17",
  forestSoft: "#93b5a7",
  paper: "#f5f0e7",
  card: "#fffdf8",
  mist: "#ece5d7",
  sage: "#e3ece6",
  line: "#d9d0bf",
  ink: "#15201b",
  inkSoft: "#46504a",
  inkMute: "#7a7d72",
  sun: "#b5843a",
};

export const SERIF = "Georgia, 'Iowan Old Style', 'Times New Roman', Times, serif";
export const SANS = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, 'Noto Sans', 'Noto Sans Ethiopic', 'PingFang SC', 'Microsoft YaHei', sans-serif";

/** Background swatches staff can pick for a block, with the text colours that read on them. */
export const BG: Record<Background, { label: string; color: string | null; dark: boolean }> = {
  none: { label: "None", color: null, dark: false },
  paper: { label: "Cream", color: C.paper, dark: false },
  mist: { label: "Sand", color: C.mist, dark: false },
  sage: { label: "Sage", color: C.sage, dark: false },
  forest: { label: "Forest green", color: C.forest, dark: true },
};

export const BUTTON_COLORS = {
  forest: { label: "Green", bg: C.forest, fg: C.paper },
  sun: { label: "Gold", bg: C.sun, fg: C.forestDeep },
  ink: { label: "Black", bg: C.ink, fg: C.paper },
} as const;

/** Text colours for a block, depending on its background. */
export type Theme = { strong: string; body: string; mute: string; accent: string; link: string; line: string; onDark: boolean };
export const theme = (look: Look | undefined): Theme =>
  BG[look?.bg ?? "none"].dark
    ? { strong: C.paper, body: "#dfe7e2", mute: C.forestSoft, accent: "#e3c48f", link: "#e3c48f", line: "#2d5a4b", onDark: true }
    : { strong: C.forestDeep, body: C.inkSoft, mute: C.inkMute, accent: C.forest, link: C.forest, line: C.line, onDark: false };

// ---------- Text helpers ----------

export const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

const SAFE_URL = /^(https?:\/\/|mailto:|tel:)/i;
const safeUrl = (u: string | null | undefined) => (u && SAFE_URL.test(u.trim()) ? u.trim() : "");

function resolveField(field: MergeField | string, fallback: string, r: RenderContext["recipient"]) {
  const v = field === "name" ? r?.name : field === "first_name" ? r?.name?.trim().split(/\s+/)[0] : field === "company" ? r?.company : field === "email" ? r?.email : "";
  return (v ?? "").trim() || (fallback ?? "").trim();
}

/** {{name}}, {{first_name|fallback}}, {{company}}, {{email}}. */
export function mergeTags(s: string, r: RenderContext["recipient"]) {
  return s.replace(/\{\{\s*(name|first_name|company|email)\s*(?:\|([^}]*))?\}\}/g, (_, key: string, fallback?: string) => resolveField(key, fallback ?? "", r));
}

type Out = { html: string; text: string };

const link = (u: string, ctx: RenderContext) => (ctx.wrapLink && /^https?:/i.test(u) ? ctx.wrapLink(u) : u);

/** Old one-line markup (**bold**, *italic*, [label](url)) on already-merged text. Still used by quotes and lot cards. */
function inline(src: string, ctx: RenderContext, linkColor: string): Out {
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

function richInline(nodes: RichInline[] | undefined, ctx: RenderContext, th: Theme) {
  let html = "";
  for (const n of nodes ?? []) {
    if (n.type === "hardBreak") html += "<br>";
    else if (n.type === "mergeTag") html += escapeHtml(resolveField(n.attrs.field, n.attrs.fallback, ctx.recipient));
    else {
      let h = escapeHtml(n.text);
      if (n.marks?.some((m) => m.type === "italic")) h = `<em>${h}</em>`;
      if (n.marks?.some((m) => m.type === "bold")) h = `<strong style="font-weight:700;">${h}</strong>`;
      const l = n.marks?.find((m) => m.type === "link") as Extract<RichMark, { type: "link" }> | undefined;
      const href = safeUrl(l?.attrs.href);
      if (href) h = `<a href="${escapeHtml(link(href, ctx))}" class="${th.onDark ? "" : "tx-link"}" style="color:${th.link};text-decoration:underline;">${h}</a>`;
      html += h;
    }
  }
  return html;
}

/** Rich text → email paragraphs and bullet tables. */
export function richHtml(doc: RichDoc, ctx: RenderContext, th: Theme, opts: { size?: number; align: string }): Out {
  const size = opts.size ?? 16;
  const parts: string[] = [];
  const tx = th.onDark ? "" : "tx";
  for (const b of doc.content) {
    if (b.type === "paragraph") {
      const h = richInline(b.content, ctx, th);
      parts.push(
        `<p class="${tx}" style="margin:0 0 16px 0;font-family:${SANS};font-size:${size}px;line-height:1.65;color:${th.body};text-align:${opts.align};">${h || "&nbsp;"}</p>`,
      );
    } else {
      parts.push(
        `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 16px 0;"${opts.align === "center" ? ' align="center"' : ""}>${b.content
          .map(
            (li) =>
              `<tr><td valign="top" style="padding:0 10px 6px 0;font-family:${SANS};font-size:${size}px;line-height:1.6;color:${C.sun};">&#9679;</td><td class="${tx}" style="padding:0 0 6px 0;font-family:${SANS};font-size:${size}px;line-height:1.6;color:${th.body};text-align:${opts.align === "center" ? "left" : opts.align};">${li.content.map((p) => richInline(p.content, ctx, th)).join("<br>")}</td></tr>`,
          )
          .join("")}</table>`,
      );
    }
  }
  // Trailing empty paragraphs only add space.
  while (parts.length && parts[parts.length - 1].includes(">&nbsp;</p>")) parts.pop();
  return { html: parts.join(""), text: richToPlain(doc, (f, fb) => resolveField(f, fb, ctx.recipient)) };
}

// ---------- Block layout ----------

const SPACE = { sm: 0.5, md: 1, lg: 1.75 } as const;

/** Padding, background and alignment of a block: shared by the renderer and the builder canvas. */
export function blockBox(b: Block, ctx: RenderContext) {
  const [top, bottom] = BASE_PAD[b.type];
  const k = SPACE[b.look?.space ?? "md"];
  const bg = BG[b.look?.bg ?? "none"];
  // A coloured band gets room inside it.
  const inset = bg.color ? 24 : 0;
  const start = ctx.dir === "rtl" ? "right" : "left";
  const align = b.look?.align ?? (b.type === "social" ? "center" : start);
  return { top: Math.round(top * k) + inset, bottom: Math.round(bottom * k) + inset, bg: bg.color, dark: bg.dark, align, theme: theme(b.look) };
}

const BASE_PAD: Record<Block["type"], [number, number]> = {
  heading: [0, 14],
  text: [0, 8],
  image: [4, 24],
  button: [8, 28],
  coffee: [4, 24],
  quote: [4, 28],
  facts: [4, 28],
  divider: [8, 28],
  spacer: [0, 0],
  columns: [4, 28],
  lots: [4, 28],
  event: [4, 28],
  signature: [8, 28],
  social: [4, 24],
  video: [4, 28],
};

function wrap(b: Block, ctx: RenderContext, inner: string) {
  const box = blockBox(b, ctx);
  // A coloured block is a full-width band with the content inset; bands after
  // each other read as one coloured section.
  const bgAttr = box.bg ? ` bgcolor="${box.bg}"` : "";
  const bgStyle = box.bg ? `background:${box.bg};` : "";
  const cls = box.bg && !box.dark ? "px band" : "px";
  return `<tr><td class="${cls}"${bgAttr} align="${box.align}" style="${bgStyle}padding:${box.top}px 48px ${box.bottom}px 48px;text-align:${box.align};">${inner}</td></tr>`;
}

// ---------- Blocks ----------

const CONTENT_W = 504;
const IMAGE_W = { full: 504, large: 420, medium: 336, small: 240 } as const;

function img(src: string, alt: string, w: number) {
  return `<img src="${escapeHtml(src)}" width="${w}" alt="${escapeHtml(alt)}" style="display:block;width:100%;max-width:${w}px;height:auto;border:0;outline:none;text-decoration:none;background:${C.mist};">`;
}

const linked = (href: string, inner: string, ctx: RenderContext) => (href ? `<a href="${escapeHtml(link(href, ctx))}" target="_blank" style="text-decoration:none;">${inner}</a>` : inner);

/** Inner HTML of one block, without the surrounding row. Empty string = nothing to show. */
function blockInner(b: Block, ctx: RenderContext): Out {
  const m = (s: string) => mergeTags(s, ctx.recipient);
  const box = blockBox(b, ctx);
  const th = box.theme;
  const align = box.align;
  const tx = th.onDark ? "" : "tx";
  const txs = th.onDark ? "" : "tx-strong";
  const txm = th.onDark ? "" : "tx-mute";
  switch (b.type) {
    case "heading": {
      const size = b.size === "xl" ? 34 : b.size === "lg" ? 26 : 20;
      const t = m(b.text);
      if (!t.trim()) return { html: "", text: "" };
      const tag = b.size === "xl" ? "h1" : "h2";
      return {
        html: `<${tag} class="${txs}" style="margin:0;font-family:${SERIF};font-size:${size}px;line-height:1.18;font-weight:400;color:${th.strong};letter-spacing:-0.2px;text-align:${align};">${escapeHtml(t)}</${tag}>`,
        text: `${t}\n${"=".repeat(Math.min(t.length, 60))}`,
      };
    }
    case "text": {
      // Blocks built in code may still pass the old text markup.
      const doc = isRichDoc(b.text) ? b.text : sanitizeRich(b.text);
      if (richIsEmpty(doc)) return { html: "", text: "" };
      return richHtml(doc, ctx, th, { align });
    }
    case "image": {
      const src = safeUrl(b.src);
      if (!src) return { html: "", text: "" };
      const w = IMAGE_W[b.width ?? "full"];
      const picture = linked(safeUrl(b.href), img(src, m(b.alt), w), ctx);
      const cap = b.caption.trim()
        ? `<p class="${txm}" style="margin:10px 0 0 0;font-family:${SANS};font-size:13px;line-height:1.5;color:${th.mute};text-align:${align};">${escapeHtml(m(b.caption))}</p>`
        : "";
      const html =
        w < CONTENT_W
          ? `<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="${w}" align="${align}" style="width:${w}px;max-width:100%;"><tr><td>${picture}</td></tr></table>${cap ? `<div style="clear:both;">${cap}</div>` : ""}`
          : `${picture}${cap}`;
      return { html, text: b.caption ? `[${m(b.alt) || "Photo"}] ${m(b.caption)}` : "" };
    }
    case "button": {
      const href = safeUrl(b.url);
      const label = m(b.label).trim();
      if (!href || !label) return { html: "", text: "" };
      return { html: button(label, link(href, ctx), b.style, b.color ?? "forest", align, th), text: `${label}: ${href}` };
    }
    case "coffee": {
      const href = safeUrl(b.url);
      const image = safeUrl(b.image);
      const facts = b.facts.filter((f) => f.label.trim() || f.value.trim());
      const factCells = facts
        .map(
          (f) =>
            `<td valign="top" style="padding:12px 16px 0 0;"><div class="tx-mute" style="font-family:${SANS};font-size:11px;line-height:1.4;letter-spacing:1px;text-transform:uppercase;color:${C.inkMute};">${escapeHtml(f.label)}</div><div class="tx-strong" style="font-family:${SERIF};font-size:18px;line-height:1.3;color:${C.forestDeep};">${escapeHtml(f.value)}</div></td>`,
        )
        .join("");
      const start = ctx.dir === "rtl" ? "right" : "left";
      const html = `
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" class="card" style="background:${C.paper};border:1px solid ${C.line};">
  ${image ? `<tr><td style="padding:0;">${linked(href, img(image, m(b.title), 502), ctx)}</td></tr>` : ""}
  <tr><td style="padding:22px 24px 24px 24px;text-align:${start};">
    ${b.eyebrow.trim() ? `<div style="font-family:${SANS};font-size:11px;line-height:1.4;letter-spacing:1.6px;text-transform:uppercase;color:${C.sun};font-weight:700;">${escapeHtml(m(b.eyebrow))}</div>` : ""}
    ${b.title.trim() ? `<div class="tx-strong" style="margin-top:6px;font-family:${SERIF};font-size:24px;line-height:1.2;color:${C.forestDeep};">${escapeHtml(m(b.title))}</div>` : ""}
    ${b.notes.trim() ? `<div style="margin-top:8px;font-family:${SERIF};font-style:italic;font-size:17px;line-height:1.45;color:${C.forest};" class="tx-accent">${escapeHtml(m(b.notes))}</div>` : ""}
    ${b.body.trim() ? `<div class="tx" style="margin-top:10px;font-family:${SANS};font-size:15px;line-height:1.6;color:${C.inkSoft};">${inline(m(b.body), ctx, C.forest).html}</div>` : ""}
    ${factCells ? `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin-top:4px;"><tr>${factCells}</tr></table>` : ""}
    ${href && b.cta.trim() ? `<div style="margin-top:20px;">${button(m(b.cta), link(href, ctx), "outline", "forest", start, theme(undefined))}</div>` : ""}
  </td></tr>
</table>`;
      const text = [m(b.eyebrow), m(b.title).toUpperCase(), m(b.notes), m(b.body), facts.map((f) => `${f.label}: ${f.value}`).join(" · "), href ? `${m(b.cta) || "More"}: ${href}` : ""]
        .filter((x) => x.trim())
        .join("\n");
      if (!image && !b.title.trim() && !b.notes.trim()) return { html: "", text: "" };
      return { html, text };
    }
    case "quote": {
      if (!b.text.trim()) return { html: "", text: "" };
      const side = ctx.dir === "rtl" ? "right" : "left";
      return {
        html: `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td style="border-${side}:3px solid ${C.sun};padding:4px 20px;text-align:${align};">
<p class="${txs}" style="margin:0;font-family:${SERIF};font-style:italic;font-size:21px;line-height:1.45;color:${th.strong};">“${inline(m(b.text), ctx, th.link).html}”</p>
${b.cite.trim() ? `<p class="${txm}" style="margin:10px 0 0 0;font-family:${SANS};font-size:13px;line-height:1.5;color:${th.mute};">${escapeHtml(m(b.cite))}</p>` : ""}
</td></tr></table>`,
        text: `“${m(b.text)}”${b.cite ? `\n  — ${m(b.cite)}` : ""}`,
      };
    }
    case "facts": {
      const items = b.items.filter((i) => i.value.trim() || i.label.trim());
      if (!items.length) return { html: "", text: "" };
      const w = Math.floor(100 / items.length);
      return {
        html: `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-top:1px solid ${th.line};border-bottom:1px solid ${th.line};"><tr>${items
          .map(
            (i) =>
              `<td class="stack" width="${w}%" valign="top" style="padding:18px 8px 18px 0;text-align:${align};"><div class="${th.onDark ? "" : "tx-accent"}" style="font-family:${SERIF};font-size:30px;line-height:1.1;color:${th.onDark ? C.paper : C.forest};">${escapeHtml(m(i.value))}</div><div class="${txm}" style="margin-top:6px;font-family:${SANS};font-size:12px;line-height:1.4;color:${th.mute};">${escapeHtml(m(i.label))}</div></td>`,
          )
          .join("")}</tr></table>`,
        text: items.map((i) => `${i.value} ${i.label}`).join("\n"),
      };
    }
    case "divider":
      return {
        html: `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td class="${th.onDark ? "" : "rule"}" style="border-top:1px solid ${th.line};font-size:0;line-height:0;height:1px;">&nbsp;</td></tr></table>`,
        text: "———",
      };
    case "spacer": {
      const h = b.size === "sm" ? 8 : b.size === "md" ? 20 : 40;
      return { html: `<div style="height:${h}px;font-size:0;line-height:0;">&nbsp;</div>`, text: "" };
    }
    case "columns": {
      const image = safeUrl(b.image);
      const href = safeUrl(b.href);
      const heading = m(b.heading).trim();
      const body = richIsEmpty(b.text) ? { html: "", text: "" } : richHtml(b.text, ctx, th, { align: ctx.dir === "rtl" ? "right" : "left", size: 15 });
      const btnHref = safeUrl(b.url);
      const label = m(b.label).trim();
      if (!image && !heading && !body.html) return { html: "", text: "" };
      const start = ctx.dir === "rtl" ? "right" : "left";
      const textCell = `<td class="stack" width="56%" valign="middle" style="padding:0;text-align:${start};">
  ${heading ? `<h3 class="${txs}" style="margin:0 0 10px 0;font-family:${SERIF};font-size:22px;line-height:1.22;font-weight:400;color:${th.strong};">${escapeHtml(heading)}</h3>` : ""}
  ${body.html}
  ${btnHref && label ? button(label, link(btnHref, ctx), "outline", "forest", start, th) : ""}
</td>`;
      const imageCell = `<td class="stack" width="44%" valign="middle" style="padding:0;">${image ? linked(href, img(image, m(b.alt), 220), ctx) : ""}</td>`;
      const gutter = `<td class="stack gap" width="24" style="width:24px;font-size:0;line-height:0;">&nbsp;</td>`;
      // Image side is the visual side: in Arabic the table itself runs right to left.
      const cells = b.side === "right" ? textCell + gutter + imageCell : imageCell + gutter + textCell;
      return {
        html: `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>${cells}</tr></table>`,
        text: [heading, body.text, btnHref && label ? `${label}: ${btnHref}` : ""].filter(Boolean).join("\n"),
      };
    }
    case "lots": {
      const rows = b.rows.filter((r) => r.lotCode.trim() || r.name.trim());
      if (!rows.length) return { html: "", text: "" };
      const start = ctx.dir === "rtl" ? "right" : "left";
      const th0 = `font-family:${SANS};font-size:10px;line-height:1.3;letter-spacing:0.8px;text-transform:uppercase;color:${th.mute};font-weight:700;padding:0 8px 8px 0;text-align:${start};border-bottom:1px solid ${th.onDark ? th.line : C.ink};`;
      const td = `font-family:${SANS};font-size:12px;line-height:1.4;color:${th.body};padding:12px 8px 12px 0;border-bottom:1px solid ${th.line};vertical-align:top;text-align:${start};`;
      const head = `<tr><th class="${txm}" style="${th0}">Lot</th><th class="${txm}" width="38%" style="${th0}">Coffee</th><th class="${txm} hide-sm" style="${th0}">Region</th><th class="${txm}" style="${th0}">Process</th><th class="${txm}" style="${th0}">Grade</th><th class="${txm} hide-sm" style="${th0}padding-right:0;">Altitude</th></tr>`;
      const body = rows
        .map((r) => {
          const u = safeUrl(r.url);
          const name = escapeHtml(r.name);
          return `<tr>
<td class="${tx}" style="${td}font-size:10px;font-weight:700;letter-spacing:0.3px;">${escapeHtml(r.lotCode)}</td>
<td style="${td}"><div class="${txs}" style="font-family:${SERIF};font-size:16px;line-height:1.25;color:${th.strong};">${u ? `<a href="${escapeHtml(link(u, ctx))}" target="_blank" class="${txs}" style="color:${th.strong};text-decoration:none;">${name}</a>` : name}</div>${r.notes ? `<div class="${th.onDark ? "" : "tx-accent"}" style="margin-top:2px;font-family:${SERIF};font-style:italic;font-size:13px;line-height:1.35;color:${th.accent};">${escapeHtml(r.notes)}</div>` : ""}</td>
<td class="${tx} hide-sm" style="${td}">${escapeHtml(r.region || "—")}</td>
<td class="${tx}" style="${td}">${escapeHtml(r.process || "—")}</td>
<td class="${tx}" style="${td}white-space:nowrap;">${escapeHtml(r.grade || "—")}</td>
<td class="${tx} hide-sm" style="${td}padding-right:0;">${escapeHtml(r.altitude || "—")}</td>
</tr>`;
        })
        .join("");
      const title = m(b.title).trim();
      const cta = safeUrl(b.url);
      const label = m(b.label).trim();
      return {
        html: `${title ? `<h3 class="${txs}" style="margin:0 0 14px 0;font-family:${SERIF};font-size:22px;line-height:1.22;font-weight:400;color:${th.strong};text-align:${start};">${escapeHtml(title)}</h3>` : ""}<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" dir="${ctx.dir}">${head}${body}</table>${
          cta && label ? `<div style="margin-top:20px;">${button(label, link(cta, ctx), "solid", "forest", start, th)}</div>` : ""
        }`,
        text: [
          title,
          ...rows.map((r) => `${r.lotCode}  ${r.name}${r.notes ? ` (${r.notes})` : ""}\n    ${[r.region, r.process, r.grade, r.altitude].filter(Boolean).join(" · ")}${r.url ? `\n    ${r.url}` : ""}`),
          cta && label ? `${label}: ${cta}` : "",
        ]
          .filter(Boolean)
          .join("\n"),
      };
    }
    case "event": {
      const name = m(b.name).trim();
      if (!name) return { html: "", text: "" };
      const start = ctx.dir === "rtl" ? "right" : "left";
      const place = [b.venue, b.city].map((s) => m(s).trim()).filter(Boolean).join(", ");
      const facts = [
        ["When", m(b.dates).trim()],
        ["Where", place],
        ["Booth", m(b.booth).trim()],
      ].filter(([, v]) => v);
      const href = safeUrl(b.url);
      const label = m(b.label).trim();
      const card = th.onDark ? "" : "card";
      const cardBg = th.onDark ? "#0f3a2d" : C.paper;
      const html = `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" class="${card}" style="background:${cardBg};border:1px solid ${th.line};border-top:3px solid ${C.sun};">
<tr><td style="padding:22px 24px 24px 24px;text-align:${start};">
  ${b.eyebrow.trim() ? `<div style="font-family:${SANS};font-size:11px;line-height:1.4;letter-spacing:1.6px;text-transform:uppercase;color:${C.sun};font-weight:700;">${escapeHtml(m(b.eyebrow))}</div>` : ""}
  <div class="${txs}" style="margin-top:6px;font-family:${SERIF};font-size:24px;line-height:1.2;color:${th.strong};">${escapeHtml(name)}</div>
  ${facts.length ? `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin-top:12px;">${facts.map(([k, v]) => `<tr><td class="${txm}" style="padding:3px 16px 3px 0;font-family:${SANS};font-size:12px;line-height:1.5;letter-spacing:1px;text-transform:uppercase;color:${th.mute};white-space:nowrap;vertical-align:top;">${k}</td><td class="${txs}" style="padding:3px 0;font-family:${SANS};font-size:15px;line-height:1.5;color:${th.strong};">${escapeHtml(v)}</td></tr>`).join("")}</table>` : ""}
  ${b.text.trim() ? `<p class="${tx}" style="margin:12px 0 0 0;font-family:${SANS};font-size:15px;line-height:1.6;color:${th.body};">${escapeHtml(m(b.text)).replace(/\n/g, "<br>")}</p>` : ""}
  ${href && label ? `<div style="margin-top:20px;">${button(label, link(href, ctx), "solid", "forest", start, th)}</div>` : ""}
</td></tr></table>`;
      return {
        html,
        text: [m(b.eyebrow).toUpperCase(), name, ...facts.map(([k, v]) => `${k}: ${v}`), m(b.text), href && label ? `${label}: ${href}` : ""].filter((x) => x.trim()).join("\n"),
      };
    }
    case "signature": {
      const name = m(b.name).trim();
      if (!name) return { html: "", text: "" };
      const start = ctx.dir === "rtl" ? "right" : "left";
      const photo = safeUrl(b.photo);
      const lines: string[] = [];
      const textLines: string[] = [name, m(b.role)];
      const a = (href: string, label: string) =>
        `<a href="${escapeHtml(link(href, ctx))}" class="${th.onDark ? "" : "tx-link"}" style="color:${th.link};text-decoration:none;">${escapeHtml(label)}</a>`;
      const row = (k: string, v: string) =>
        `<div style="font-family:${SANS};font-size:13px;line-height:1.6;color:${th.body};" class="${tx}"><span class="${txm}" style="color:${th.mute};">${k}</span>&nbsp; ${v}</div>`;
      if (b.phone.trim()) {
        lines.push(row("Phone", a(`tel:${b.phone.replace(/[^\d+]/g, "")}`, b.phone.trim())));
        textLines.push(`Phone: ${b.phone.trim()}`);
      }
      if (b.whatsapp.trim()) {
        const digits = b.whatsapp.replace(/\D/g, "");
        lines.push(row("WhatsApp", a(`https://wa.me/${digits}`, b.whatsapp.trim())));
        textLines.push(`WhatsApp: https://wa.me/${digits}`);
      }
      if (b.email.trim()) {
        lines.push(row("Email", a(`mailto:${b.email.trim()}`, b.email.trim())));
        textLines.push(`Email: ${b.email.trim()}`);
      }
      const photoCell = photo
        ? `<td width="72" valign="top" style="width:72px;padding:0 16px 0 0;"><img src="${escapeHtml(photo)}" width="72" height="72" alt="${escapeHtml(name)}" style="display:block;width:72px;height:72px;border:0;border-radius:36px;object-fit:cover;background:${C.mist};"></td>`
        : "";
      return {
        html: `<table role="presentation" cellpadding="0" cellspacing="0" border="0" dir="${ctx.dir}"${align === "center" ? ' align="center"' : ""}><tr>${photoCell}<td valign="top" style="text-align:${start};">
<div class="${txs}" style="font-family:${SERIF};font-size:19px;line-height:1.3;color:${th.strong};">${escapeHtml(name)}</div>
${b.role.trim() ? `<div class="${txm}" style="margin:2px 0 6px 0;font-family:${SANS};font-size:13px;line-height:1.5;color:${th.mute};">${escapeHtml(m(b.role))}</div>` : ""}
${lines.join("")}
</td></tr></table>`,
        text: textLines.filter((x) => x.trim()).join("\n"),
      };
    }
    case "social": {
      const links = (ctx.social ?? []).filter((s) => safeUrl(s.url));
      if (!links.length) return { html: "", text: "" };
      const intro = m(b.text).trim();
      const pills = links
        .map(
          (s) =>
            `<td style="padding:0 4px 8px 4px;"><a href="${escapeHtml(link(safeUrl(s.url), ctx))}" target="_blank" class="${th.onDark ? "" : "btn-ot"}" style="display:inline-block;padding:7px 14px;border:1px solid ${th.onDark ? th.mute : C.line};font-family:${SANS};font-size:13px;line-height:1.2;font-weight:600;color:${th.onDark ? C.paper : C.forest};text-decoration:none;">${escapeHtml(s.label)}</a></td>`,
        )
        .join("");
      return {
        html: `${intro ? `<p class="${txm}" style="margin:0 0 10px 0;font-family:${SANS};font-size:13px;line-height:1.5;color:${th.mute};text-align:${align};">${escapeHtml(intro)}</p>` : ""}<table role="presentation" cellpadding="0" cellspacing="0" border="0"${align === "center" ? ' align="center"' : align === "right" ? ' align="right"' : ""} style="margin:0 -4px;"><tr>${pills}</tr></table>`,
        text: [intro, ...links.map((s) => `${s.label}: ${s.url}`)].filter(Boolean).join("\n"),
      };
    }
    case "video": {
      const image = safeUrl(b.image);
      const href = safeUrl(b.url);
      if (!image || !href) return { html: "", text: "" };
      const label = m(b.caption).trim() || "Watch the video";
      // A play bar under the picture: drawn with a table cell, so it shows in
      // every client (overlays need background images that Outlook drops).
      const html = `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td>${linked(href, img(image, m(b.alt) || label, CONTENT_W), ctx)}</td></tr>
<tr><td bgcolor="${C.forest}" style="background:${C.forest};padding:0;"><a href="${escapeHtml(link(href, ctx))}" target="_blank" style="display:block;padding:13px 18px;font-family:${SANS};font-size:15px;line-height:1.2;font-weight:600;color:${C.paper};text-decoration:none;text-align:${ctx.dir === "rtl" ? "right" : "left"};"><span style="display:inline-block;width:26px;height:26px;line-height:26px;border-radius:13px;background:${C.sun};color:${C.forestDeep};text-align:center;font-size:11px;margin-${ctx.dir === "rtl" ? "left" : "right"}:10px;">&#9654;</span>${escapeHtml(label)}</a></td></tr></table>`;
      return { html, text: `${label}: ${href}` };
    }
  }
}

/** One block as a table row (`<tr>…</tr>`), or empty when it has nothing to show. */
export function renderBlock(b: Block, ctx: RenderContext): Out {
  const inner = blockInner(b, ctx);
  if (!inner.html) return inner;
  return { html: wrap(b, ctx, inner.html), text: inner.text };
}

function button(label: string, href: string, style: "solid" | "outline", color: keyof typeof BUTTON_COLORS, align: string, th: Theme) {
  const solid = style === "solid";
  const c = BUTTON_COLORS[color];
  // On a dark band a green button would vanish: use gold instead.
  const bg = th.onDark && color === "forest" ? BUTTON_COLORS.sun : c;
  const fg = solid ? bg.fg : th.onDark ? C.paper : bg.bg;
  const border = th.onDark && !solid ? C.paper : bg.bg;
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="border-collapse:separate;"${align === "center" ? ' align="center"' : align === "right" ? ' align="right"' : ""}><tr><td align="center" bgcolor="${solid ? bg.bg : ""}" class="${th.onDark ? "" : solid ? "btn" : "btn-o"}" style="border-radius:2px;${solid ? `background:${bg.bg};` : ""}border:1.5px solid ${border};">
<a href="${escapeHtml(href)}" target="_blank" style="display:inline-block;padding:14px 30px;font-family:${SANS};font-size:15px;line-height:1.2;font-weight:600;color:${fg};text-decoration:none;border-radius:2px;" class="${th.onDark ? "" : solid ? "btn-t" : "btn-ot"}">${escapeHtml(label)}&nbsp;&rarr;</a>
</td></tr></table>`;
}

// ---------- Document ----------

/** The parts around the content: shared by renderEmail and the builder canvas. */
export function emailChrome(ctx: RenderContext) {
  const align = ctx.dir === "rtl" ? "right" : "left";
  const logoH = 44;
  const logoW = Math.round((ctx.logoWidth / (ctx.logoHeight || 1)) * logoH) || 116;
  const logo = ctx.logoUrl
    ? `<img src="${escapeHtml(ctx.logoUrl)}" width="${logoW}" height="${logoH}" alt="${escapeHtml(ctx.siteName)}" style="display:block;border:0;width:${logoW}px;height:${logoH}px;font-family:${SERIF};font-size:22px;color:${ctx.logoStyle === "mono" ? C.paper : C.forestDeep};">`
    : `<span style="font-family:${SERIF};font-size:24px;color:${ctx.logoStyle === "mono" ? C.paper : C.forestDeep};">${escapeHtml(ctx.siteName)}</span>`;
  const headerBg = ctx.logoStyle === "mono" ? C.forest : C.card;
  const siteHost = ctx.siteUrl.replace(/^https?:\/\//, "").split("/")[0].replace(/^www\./, "");
  const reason = ctx.footer.reason.replace("{site}", siteHost);
  const social = (ctx.social ?? [])
    .filter((s) => safeUrl(s.url))
    .map((s) => `<a href="${escapeHtml(link(safeUrl(s.url), ctx))}" style="color:${C.paper};text-decoration:underline;">${escapeHtml(s.label)}</a>`)
    .join(" &nbsp;·&nbsp; ");

  const header = `<tr><td align="${align}" style="background:${headerBg};padding:28px 48px;" class="px">${ctx.siteUrl ? `<a href="${escapeHtml(link(ctx.siteUrl, ctx))}" style="text-decoration:none;">${logo}</a>` : logo}</td></tr>
    <tr><td style="background:${C.sun};height:3px;font-size:0;line-height:0;">&nbsp;</td></tr>`;
  const footer = `<tr><td class="px" style="background:${C.forestDeep};padding:32px 48px;text-align:${align};" dir="${ctx.dir}">
      <div style="font-family:${SERIF};font-size:20px;line-height:1.3;color:${C.paper};">${escapeHtml(ctx.siteName)}</div>
      ${ctx.address ? `<div style="margin-top:8px;font-family:${SANS};font-size:12px;line-height:1.6;color:${C.forestSoft};">${escapeHtml(ctx.address).replace(/\n/g, "<br>")}</div>` : ""}
      ${social ? `<div style="margin-top:14px;font-family:${SANS};font-size:12px;line-height:1.6;color:${C.paper};">${social}</div>` : ""}
      <div style="margin-top:18px;font-family:${SANS};font-size:12px;line-height:1.6;color:${C.forestSoft};">
        ${ctx.unsubscribeUrl ? `${escapeHtml(reason)}<br>` : ""}
        <a href="${escapeHtml(link(ctx.siteUrl, ctx))}" style="color:${C.paper};text-decoration:underline;">${escapeHtml(ctx.footer.visit)}</a>
        ${ctx.unsubscribeUrl ? ` &nbsp;·&nbsp; <a href="${escapeHtml(ctx.unsubscribeUrl)}" style="color:${C.paper};text-decoration:underline;">${escapeHtml(ctx.footer.unsubscribe)}</a>` : ""}
      </div>
    </td></tr>`;
  return { header, footer, reason };
}

export const EMAIL_CSS = `
  :root { color-scheme: light dark; supported-color-schemes: light dark; }
  body { margin:0 !important; padding:0 !important; width:100% !important; -webkit-text-size-adjust:100%; -ms-text-size-adjust:100%; }
  table { border-collapse:collapse; mso-table-lspace:0pt; mso-table-rspace:0pt; }
  img { -ms-interpolation-mode:bicubic; }
  a[x-apple-data-detectors] { color:inherit !important; text-decoration:none !important; }
  @media screen and (max-width:620px) {
    .container { width:100% !important; }
    .px { padding-left:24px !important; padding-right:24px !important; }
    .stack { display:block !important; width:100% !important; }
    .gap { height:16px !important; }
    .hide-sm { display:none !important; }
  }
  @media (prefers-color-scheme: dark) {
    .bg-outer { background:#0b1512 !important; }
    .bg-card { background:#12211c !important; }
    .card, .band { background:#182b24 !important; border-color:#2a3d35 !important; }
    .tx { color:#d9d3c6 !important; }
    .tx-strong { color:#f5f0e7 !important; }
    .tx-mute { color:#a3ab9f !important; }
    .tx-accent, .tx-link { color:#9fd0b9 !important; }
    .rule { border-color:#2a3d35 !important; }
    .btn { background:#e3c48f !important; border-color:#e3c48f !important; }
    .btn-t { color:#0b1512 !important; }
    .btn-o { border-color:#9fd0b9 !important; }
    .btn-ot { color:#9fd0b9 !important; }
  }
  [data-ogsc] .tx { color:#d9d3c6 !important; }
  [data-ogsc] .tx-strong { color:#f5f0e7 !important; }
  [data-ogsb] .bg-card { background:#12211c !important; }
`;

export function renderEmail(input: RenderInput, ctx: RenderContext): { html: string; text: string } {
  const parts = input.blocks.map((b) => renderBlock(b, ctx));
  const body = parts.map((p) => p.html).join("\n");
  const subject = mergeTags(input.subject, ctx.recipient);
  const preheader = mergeTags(input.preheader, ctx.recipient);
  const chrome = emailChrome(ctx);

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
<style>${EMAIL_CSS}</style>
</head>
<body class="bg-outer" style="margin:0;padding:0;background:${C.mist};">
${pre}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" class="bg-outer" style="background:${C.mist};">
<tr><td align="center" style="padding:32px 12px;">
  <!--[if mso]><table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0"><tr><td><![endif]-->
  <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" class="container" style="width:600px;max-width:600px;">
    ${chrome.header}
    <tr><td class="bg-card" style="background:${C.card};" dir="${ctx.dir}">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
        <tr><td style="height:40px;font-size:0;line-height:0;">&nbsp;</td></tr>
        ${body}
        <tr><td style="height:24px;font-size:0;line-height:0;">&nbsp;</td></tr>
      </table>
    </td></tr>
    ${chrome.footer}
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
    ctx.unsubscribeUrl ? `${chrome.reason}\n${ctx.footer.unsubscribe}: ${ctx.unsubscribeUrl}` : "",
  ]
    .filter(Boolean)
    .join("\n");

  return { html, text };
}
