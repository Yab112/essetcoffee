// Rich text as a small, safe, structured document. The editor (Tiptap) reads
// and writes this exact JSON shape, the email renderer turns it into inline-
// styled HTML, and the website editors turn it into markdown. Nothing here
// ever stores or trusts HTML.
//
// Allowed: paragraphs, bulleted lists, line breaks, bold, italic, links
// (http, https, mailto, tel) and "merge tags" (the reader's first name or
// company, with a fallback word).
//
// Older campaigns stored text as a tiny markup (**bold**, *italic*,
// [label](url), "- " bullets, {{first_name|friend}}); `richFromLegacy`
// converts that on load, so old drafts open in the new editor unchanged.

export const MERGE_FIELDS = ["first_name", "name", "company", "email"] as const;
export type MergeField = (typeof MERGE_FIELDS)[number];

export const MERGE_LABELS: Record<MergeField, { label: string; fallback: string }> = {
  first_name: { label: "First name", fallback: "friend" },
  name: { label: "Full name", fallback: "friend" },
  company: { label: "Company", fallback: "your team" },
  email: { label: "Email address", fallback: "" },
};

export type RichMark = { type: "bold" } | { type: "italic" } | { type: "link"; attrs: { href: string } };
export type RichText = { type: "text"; text: string; marks?: RichMark[] };
export type RichInline = RichText | { type: "hardBreak" } | { type: "mergeTag"; attrs: { field: MergeField; fallback: string } };
export type RichPara = { type: "paragraph"; content?: RichInline[] };
export type RichList = { type: "bulletList"; content: { type: "listItem"; content: RichPara[] }[] };
export type RichDoc = { type: "doc"; content: (RichPara | RichList)[] };

export const emptyRich = (): RichDoc => ({ type: "doc", content: [{ type: "paragraph" }] });

const SAFE_HREF = /^(https?:\/\/|mailto:|tel:)/i;
export const safeHref = (u: unknown) => (typeof u === "string" && SAFE_HREF.test(u.trim()) && u.length <= 2000 ? u.trim() : "");

const MAX_TEXT = 12_000;

// ---------- Sanitising (anything in, only the allowed shape out) ----------

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);

function cleanMarks(v: unknown): RichMark[] | undefined {
  if (!Array.isArray(v)) return undefined;
  const out: RichMark[] = [];
  for (const m of v) {
    if (!isObj(m)) continue;
    if ((m.type === "bold" || m.type === "italic") && !out.some((x) => x.type === m.type)) out.push({ type: m.type });
    if (m.type === "link" && isObj(m.attrs) && !out.some((x) => x.type === "link")) {
      const href = safeHref(m.attrs.href);
      if (href) out.push({ type: "link", attrs: { href } });
    }
  }
  return out.length ? out : undefined;
}

function cleanInline(v: unknown, budget: { left: number }): RichInline[] {
  if (!Array.isArray(v)) return [];
  const out: RichInline[] = [];
  for (const n of v) {
    if (!isObj(n) || budget.left <= 0) continue;
    if (n.type === "text" && typeof n.text === "string" && n.text) {
      const text = n.text.slice(0, budget.left);
      budget.left -= text.length;
      const marks = cleanMarks(n.marks);
      out.push(marks ? { type: "text", text, marks } : { type: "text", text });
    } else if (n.type === "hardBreak") out.push({ type: "hardBreak" });
    else if (n.type === "mergeTag" && isObj(n.attrs) && (MERGE_FIELDS as readonly string[]).includes(String(n.attrs.field))) {
      const field = n.attrs.field as MergeField;
      const fallback = typeof n.attrs.fallback === "string" ? n.attrs.fallback.slice(0, 40) : MERGE_LABELS[field].fallback;
      out.push({ type: "mergeTag", attrs: { field, fallback } });
    }
  }
  return out;
}

function cleanPara(n: Record<string, unknown>, budget: { left: number }): RichPara {
  const content = cleanInline(n.content, budget);
  return content.length ? { type: "paragraph", content } : { type: "paragraph" };
}

/** Returns a valid RichDoc from anything (JSON from the browser, old text, null). */
export function sanitizeRich(v: unknown): RichDoc {
  if (typeof v === "string") return richFromLegacy(v);
  if (!isObj(v) || v.type !== "doc" || !Array.isArray(v.content)) return emptyRich();
  const budget = { left: MAX_TEXT };
  const content: RichDoc["content"] = [];
  for (const n of v.content.slice(0, 200)) {
    if (!isObj(n)) continue;
    if (n.type === "paragraph") content.push(cleanPara(n, budget));
    else if ((n.type === "bulletList" || n.type === "orderedList") && Array.isArray(n.content)) {
      const items: RichList["content"] = [];
      for (const li of n.content.slice(0, 100)) {
        if (!isObj(li) || !Array.isArray(li.content)) continue;
        // Flatten nested lists into paragraphs of the item: email lists stay one level deep.
        const paras: RichPara[] = [];
        for (const c of li.content) {
          if (!isObj(c)) continue;
          if (c.type === "paragraph") paras.push(cleanPara(c, budget));
          else if (Array.isArray(c.content))
            for (const sub of c.content) if (isObj(sub) && Array.isArray(sub.content)) for (const p of sub.content) if (isObj(p)) paras.push(cleanPara(p, budget));
        }
        items.push({ type: "listItem", content: paras.length ? paras : [{ type: "paragraph" }] });
      }
      if (items.length) content.push({ type: "bulletList", content: items });
    } else if (n.type === "heading" || n.type === "blockquote") {
      // Pasted from elsewhere: keep the words as a paragraph.
      const inner = n.type === "blockquote" && Array.isArray(n.content) ? n.content : [n];
      for (const p of inner) if (isObj(p)) content.push(cleanPara(p, budget));
    }
  }
  return content.length ? { type: "doc", content } : emptyRich();
}

export const isRichDoc = (v: unknown): v is RichDoc => isObj(v) && v.type === "doc";

/** True when there is no visible text (an empty editor). */
export function richIsEmpty(doc: RichDoc | null | undefined) {
  if (!doc) return true;
  return !doc.content.some((b) =>
    b.type === "paragraph" ? b.content?.some((i) => i.type === "mergeTag" || (i.type === "text" && i.text.trim())) : b.content.length > 0,
  );
}

// ---------- Old text markup → RichDoc ----------

const TAG_RE = /\{\{\s*(name|first_name|company|email)\s*(?:\|([^}]*))?\}\}/g;

/** "Dear {{first_name|friend}}" → text + merge tag nodes (no other markup). */
export function lineToInline(s: string, marks?: RichMark[]): RichInline[] {
  const out: RichInline[] = [];
  let last = 0;
  for (const m of s.matchAll(TAG_RE)) {
    if (m.index > last) out.push(marks ? { type: "text", text: s.slice(last, m.index), marks } : { type: "text", text: s.slice(last, m.index) });
    const field = m[1] as MergeField;
    out.push({ type: "mergeTag", attrs: { field, fallback: (m[2] ?? "").trim() } });
    last = m.index + m[0].length;
  }
  if (last < s.length) out.push(marks ? { type: "text", text: s.slice(last), marks } : { type: "text", text: s.slice(last) });
  return out;
}

/** Merge tags back into the stored one-line form used by headings, buttons and subjects. */
export function inlineToLine(nodes: RichInline[] | undefined): string {
  return (nodes ?? [])
    .map((n) => (n.type === "text" ? n.text : n.type === "hardBreak" ? " " : `{{${n.attrs.field}${n.attrs.fallback ? `|${n.attrs.fallback}` : ""}}}`))
    .join("");
}

/** **bold**, *italic*, [label](url) and merge tags on one line. */
function legacyInline(src: string): RichInline[] {
  const out: RichInline[] = [];
  const re = /\*\*([^*]+)\*\*|\*([^*]+)\*|\[([^\]]+)\]\(([^)\s]+)\)/g;
  let last = 0;
  for (const m of src.matchAll(re)) {
    out.push(...lineToInline(src.slice(last, m.index)));
    if (m[1]) out.push(...lineToInline(m[1], [{ type: "bold" }]));
    else if (m[2]) out.push(...lineToInline(m[2], [{ type: "italic" }]));
    else {
      const href = safeHref(m[4]);
      out.push(...lineToInline(m[3], href ? [{ type: "link", attrs: { href } }] : undefined));
    }
    last = m.index + m[0].length;
  }
  out.push(...lineToInline(src.slice(last)));
  return out;
}

export function richFromLegacy(text: string): RichDoc {
  const src = text.replace(/\r\n/g, "\n").trim();
  if (!src) return emptyRich();
  const content: RichDoc["content"] = [];
  for (const para of src.split(/\n{2,}/)) {
    const lines = para.split("\n");
    if (lines.every((l) => /^\s*[-•*]\s+/.test(l))) {
      content.push({
        type: "bulletList",
        content: lines.map((l) => {
          const c = legacyInline(l.replace(/^\s*[-•*]\s+/, ""));
          return { type: "listItem", content: [c.length ? { type: "paragraph", content: c } : { type: "paragraph" }] };
        }),
      });
    } else {
      const c: RichInline[] = [];
      lines.forEach((l, i) => {
        if (i) c.push({ type: "hardBreak" });
        c.push(...legacyInline(l));
      });
      content.push(c.length ? { type: "paragraph", content: c } : { type: "paragraph" });
    }
  }
  return { type: "doc", content };
}

// ---------- Markdown (for website fields that are stored as markdown) ----------

const mdEscape = (s: string) => s.replace(/([\\*_[\]`])/g, "\\$1");

function inlineToMarkdown(nodes: RichInline[] | undefined): string {
  let out = "";
  for (const n of nodes ?? []) {
    if (n.type === "hardBreak") out += "  \n";
    else if (n.type === "mergeTag") out += n.attrs.fallback;
    else {
      let t = mdEscape(n.text);
      const lead = t.match(/^\s*/)![0];
      const trail = t.match(/\s*$/)![0];
      let core = t.trim();
      if (!core) {
        out += t;
        continue;
      }
      if (n.marks?.some((m) => m.type === "italic")) core = `*${core}*`;
      if (n.marks?.some((m) => m.type === "bold")) core = `**${core}**`;
      const link = n.marks?.find((m) => m.type === "link") as Extract<RichMark, { type: "link" }> | undefined;
      if (link) core = `[${core}](${link.attrs.href.replace(/\)/g, "%29")})`;
      t = lead + core + trail;
      out += t;
    }
  }
  // Adjacent runs with the same mark ("**a****b**") read badly; join them.
  return out.replace(/\*\*\*\*/g, "");
}

export function richToMarkdown(doc: RichDoc): string {
  return doc.content
    .map((b) =>
      b.type === "paragraph"
        ? inlineToMarkdown(b.content)
        : b.content.map((li) => `- ${li.content.map((p) => inlineToMarkdown(p.content)).join(" ")}`).join("\n"),
    )
    .map((s) => s.replace(/[ \t]+$/gm, (m) => (m === "  " ? m : "")))
    .filter((s, i, a) => s.trim() || (i > 0 && a[i - 1].trim()))
    .join("\n\n")
    .trim();
}

/**
 * Markdown as the website writes it (paragraphs, "- " lists, **bold**,
 * *italic*, [links](…), "## " headings kept as bold paragraphs) → RichDoc.
 */
export function markdownToRich(md: string | null | undefined): RichDoc {
  const src = (md ?? "").replace(/\r\n/g, "\n").trim();
  if (!src) return emptyRich();
  const content: RichDoc["content"] = [];
  const unescape = (nodes: RichInline[]) => nodes.map((n) => (n.type === "text" ? { ...n, text: n.text.replace(/\\([\\*_[\]`])/g, "$1") } : n));
  for (const block of src.split(/\n{2,}/)) {
    const lines = block.split("\n");
    if (lines.every((l) => /^\s*([-*•]|\d+[.)])\s+/.test(l))) {
      content.push({
        type: "bulletList",
        content: lines.map((l) => ({ type: "listItem", content: [{ type: "paragraph", content: unescape(legacyInline(l.replace(/^\s*([-*•]|\d+[.)])\s+/, ""))) }] })),
      });
      continue;
    }
    const heading = /^#{1,6}\s+(.*)$/.exec(block.trim());
    if (heading && lines.length === 1) {
      content.push({ type: "paragraph", content: lineToInline(heading[1], [{ type: "bold" }]) });
      continue;
    }
    const c: RichInline[] = [];
    lines.forEach((l, i) => {
      if (i) c.push({ type: "hardBreak" });
      c.push(...unescape(legacyInline(l.replace(/ {2}$/, ""))));
    });
    content.push({ type: "paragraph", content: c });
  }
  return { type: "doc", content };
}

// ---------- Plain text ----------

export function richToPlain(doc: RichDoc, resolve: (field: MergeField, fallback: string) => string, withLinks = true): string {
  const line = (nodes: RichInline[] | undefined) =>
    (nodes ?? [])
      .map((n) => {
        if (n.type === "hardBreak") return "\n";
        if (n.type === "mergeTag") return resolve(n.attrs.field, n.attrs.fallback);
        const link = n.marks?.find((m) => m.type === "link") as Extract<RichMark, { type: "link" }> | undefined;
        return link && withLinks && link.attrs.href !== n.text ? `${n.text} (${link.attrs.href.replace(/^mailto:/, "")})` : n.text;
      })
      .join("");
  return doc.content
    .map((b) => (b.type === "paragraph" ? line(b.content) : b.content.map((li) => `  - ${li.content.map((p) => line(p.content)).join(" ")}`).join("\n")))
    .filter((s) => s.trim())
    .join("\n\n");
}

/** Every link target in a document (for the "check before sending" list). */
export function richLinks(doc: RichDoc): { text: string; href: string }[] {
  const out: { text: string; href: string }[] = [];
  const walk = (nodes: RichInline[] | undefined) => {
    for (const n of nodes ?? []) {
      if (n.type !== "text") continue;
      const l = n.marks?.find((m) => m.type === "link") as Extract<RichMark, { type: "link" }> | undefined;
      if (l) out.push({ text: n.text, href: l.attrs.href });
    }
  };
  for (const b of doc.content) {
    if (b.type === "paragraph") walk(b.content);
    else for (const li of b.content) for (const p of li.content) walk(p.content);
  }
  return out;
}

// ---------- Plain paragraphs (website fields shown as paragraphs) ----------

/** Text where a blank line separates paragraphs → RichDoc. No markup is read. */
export function plainToRich(text: string | null | undefined): RichDoc {
  const src = (text ?? "").replace(/\r\n/g, "\n").trim();
  if (!src) return emptyRich();
  return {
    type: "doc",
    content: src.split(/\n\s*\n/).map((para) => {
      const c: RichInline[] = [];
      para.split("\n").forEach((line, i) => {
        if (i) c.push({ type: "hardBreak" });
        if (line) c.push({ type: "text", text: line });
      });
      return c.length ? { type: "paragraph", content: c } : { type: "paragraph" };
    }),
  };
}

/** RichDoc → text with a blank line between paragraphs, the way the website reads it. */
export function richToParagraphs(doc: RichDoc): string {
  const line = (nodes: RichInline[] | undefined) =>
    (nodes ?? []).map((n) => (n.type === "text" ? n.text : n.type === "hardBreak" ? "\n" : n.attrs.fallback)).join("");
  return doc.content
    .map((b) => (b.type === "paragraph" ? line(b.content) : b.content.map((li) => `- ${li.content.map((p) => line(p.content)).join(" ")}`).join("\n")))
    .map((s) => s.trim())
    .filter(Boolean)
    .join("\n\n");
}
