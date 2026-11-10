// Links in plain words. Staff never type web addresses for our own site:
// they pick "A page on our website", "Email us", "WhatsApp" or "Another
// website", and every link is described back as "Opens: …". Client-safe.

export type SitePage = {
  /** Path without the language, e.g. "/coffees/yirgacheffe-g1". May carry a query. */
  path: string;
  /** "Yirgacheffe G1 Washed" */
  label: string;
  /** Shown after the label: "lot page", "region page". */
  kind: string;
  group: "Main pages" | "Coffees" | "Regions" | "Journal";
};

export type LinkOptions = {
  /** Public website address, no trailing slash. */
  base: string;
  pages: SitePage[];
  email: string;
  whatsapp: string;
};

export type LinkKind = "page" | "email" | "whatsapp" | "web";

export const pageUrl = (o: LinkOptions, locale: string, path: string) => `${o.base}/${locale}${path === "/" ? "" : path}`;
export const whatsappUrl = (phone: string) => `https://wa.me/${phone.replace(/\D/g, "")}`;

/** "esetcoffee.com/path" → "https://esetcoffee.com/path". */
export function normalizeWebAddress(input: string) {
  const v = input.trim();
  if (!v) return "";
  if (/^(https?:\/\/|mailto:|tel:)/i.test(v)) return v;
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return `mailto:${v}`;
  return `https://${v.replace(/^\/+/, "")}`;
}

/** Which of our pages a URL points at, if any. */
export function findPage(o: LinkOptions, url: string): SitePage | null {
  if (!url.startsWith(o.base)) return null;
  const rest = url.slice(o.base.length) || "/";
  const m = /^\/([a-z]{2})(?=\/|\?|$)(.*)$/.exec(rest);
  const path = m ? m[2] || "/" : rest;
  const [p, q] = path.split("?");
  const exact = o.pages.find((x) => x.path === path);
  if (exact) return exact;
  // A sample request for particular lots is still the sample form.
  if (q && /(^|&)type=sample/.test(q)) return o.pages.find((x) => x.path === "/contact?type=sample") ?? null;
  return o.pages.find((x) => x.path === (p || "/")) ?? null;
}

export function linkKind(o: LinkOptions, url: string): LinkKind {
  if (!url) return "page";
  if (/^mailto:/i.test(url)) return "email";
  if (/^https:\/\/(wa\.me|api\.whatsapp\.com)\//i.test(url)) return "whatsapp";
  if (url.startsWith(o.base)) return "page";
  return "web";
}

/** "Opens: Yirgacheffe G1 Washed lot page" and friends. */
export function describeLink(o: LinkOptions, url: string): { text: string; broken: boolean } {
  const u = url.trim();
  if (!u) return { text: "No link yet", broken: true };
  if (/^mailto:/i.test(u)) return { text: `Writes an email to ${decodeURIComponent(u.slice(7).split("?")[0])}`, broken: false };
  if (/^tel:/i.test(u)) return { text: `Calls ${u.slice(4)}`, broken: false };
  if (/^https:\/\/(wa\.me|api\.whatsapp\.com)\//i.test(u)) return { text: `Opens a WhatsApp chat with +${u.replace(/\D/g, "")}`, broken: false };
  if (u.startsWith(o.base)) {
    const p = findPage(o, u);
    if (p) return { text: `Opens: ${p.label}${p.kind ? ` ${p.kind}` : ""}`, broken: false };
    return { text: "Opens a page on our website that no longer exists", broken: true };
  }
  if (!/^https?:\/\/[^\s/]+\.[^\s/]+/i.test(u)) return { text: "This address doesn’t look right", broken: true };
  return { text: `Opens another website: ${u.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "").slice(0, 60)}`, broken: false };
}

/** The YouTube video id in a link, for an automatic thumbnail. */
export function youtubeId(url: string) {
  const m = /(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([\w-]{11})/i.exec(url);
  return m?.[1] ?? null;
}
