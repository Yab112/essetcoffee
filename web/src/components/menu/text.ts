import { birr, fromPrice, spiceOf } from "@eset/core/menu-format";
import { promoActive } from "@eset/core/menu-time";
import type { PublicMenuItem, PublicOptionGroup } from "@eset/core/types/menu";

// Words and small helpers for the guest menu (/menu). English and Amharic.

export type Lang = "en" | "am";

export const T = {
  en: {
    menu: "Menu",
    language: "Language",
    search: "Search the menu",
    clear: "Clear",
    filters: "Filters",
    popular: "Popular now",
    soldOut: "Sold out",
    offer: "Offer",
    from: (p: string) => `from ${p}`,
    served: (h: string) => `Served ${h}`,
    available: (when: string) => `Available ${when}`,
    notNow: "Not served right now",
    empty: "The menu will be here soon.",
    noMatch: "Nothing matches.",
    reset: "Show the whole menu",
    close: "Close",
    photo: (n: number, of: number) => `Photo ${n} of ${of}`,
    sizes: "Sizes",
    contains: "Contains",
    kcal: (n: number) => `${n} kcal`,
    ready: (n: number) => `Ready in about ${n} min`,
    origin: "Coffee from",
    pairs: "Goes well with",
    choose: (n: number) => `Choose ${n}`,
    upTo: (n: number) => `Up to ${n}`,
    optional: "Optional",
    prices: "Prices in Ethiopian Birr",
    feedback: "Tell us about your visit",
  },
  am: {
    menu: "ሜኑ",
    language: "ቋንቋ",
    search: "ሜኑ ውስጥ ይፈልጉ",
    clear: "አጽዳ",
    filters: "ማጣሪያዎች",
    popular: "አሁን ተወዳጅ",
    soldOut: "አልቋል",
    offer: "ቅናሽ",
    from: (p: string) => `ከ${p} ጀምሮ`,
    served: (h: string) => `${h} ይቀርባል`,
    available: (when: string) => `${when} ይገኛል`,
    notNow: "አሁን አይቀርብም",
    empty: "ሜኑው በቅርቡ ይቀርባል።",
    noMatch: "ምንም አልተገኘም።",
    reset: "ሙሉ ሜኑውን አሳይ",
    close: "ዝጋ",
    photo: (n: number, of: number) => `ፎቶ ${n} ከ${of}`,
    sizes: "መጠኖች",
    contains: "በውስጡ ያለው",
    kcal: (n: number) => `${n} ካሎሪ`,
    ready: (n: number) => `በ${n} ደቂቃ ገደማ ይደርሳል`,
    origin: "የቡናው መገኛ",
    pairs: "አብሮ የሚሄድ",
    choose: (n: number) => `${n} ይምረጡ`,
    upTo: (n: number) => `እስከ ${n}`,
    optional: "አማራጭ",
    prices: "ዋጋዎች በኢትዮጵያ ብር",
    feedback: "ስለ ጉብኝትዎ ይንገሩን",
  },
};

export type Words = (typeof T)[Lang];

/** "60 Br" / "60 ብር". */
export const money = (n: number, lang: Lang) => (lang === "am" ? birr(n).replace("Br", "ብር") : birr(n));

export const pick = (lang: Lang, en: string | null | undefined, am: string | null | undefined) => (lang === "am" && am ? am : (en ?? ""));

/** `/menu`, with the language and the open item. */
export function menuHref(lang: Lang, item?: string | null) {
  const q = new URLSearchParams();
  if (lang === "am") q.set("lang", "am");
  if (item) q.set("item", item);
  const s = q.toString();
  return s ? `/menu?${s}` : "/menu";
}

/** What the price line shows: an offer (old and new), "from" the cheapest size, or one price. */
export function priceOf(i: PublicMenuItem, today: string): { now: number | null; was: number | null; from: boolean } {
  if (i.variants.length) return { now: fromPrice(i), was: null, from: i.variants.length > 1 };
  if (i.price != null && promoActive(i, today)) return { now: i.promoPrice, was: i.price, from: false };
  return { now: i.price, was: null, from: false };
}

// ---------- Filters

export const FILTERS: { key: string; en: string; am: string; test: (i: PublicMenuItem) => boolean }[] = [
  { key: "fasting", en: "ጾም · Fasting", am: "ጾም", test: (i) => i.tags.includes("fasting") },
  { key: "vegetarian", en: "Vegetarian", am: "ያለ ሥጋ", test: (i) => i.tags.includes("vegetarian") || i.tags.includes("vegan") },
  { key: "vegan", en: "Vegan", am: "ቪጋን", test: (i) => i.tags.includes("vegan") },
  { key: "gluten_free", en: "Gluten-free", am: "ከግሉተን ነጻ", test: (i) => i.tags.includes("gluten_free") && !i.allergens.includes("gluten") },
  { key: "no_nuts", en: "No nuts", am: "ለውዝ የሌለው", test: (i) => !i.allergens.includes("nuts") && !i.allergens.includes("peanuts") },
  { key: "not_spicy", en: "Not spicy", am: "ቅመም የሌለው", test: (i) => spiceOf(i) === 0 },
];

/** Every word of the search must be in the item's names or descriptions, in either language. */
export function matches(i: PublicMenuItem, sectionText: string, q: string, filters: string[]) {
  for (const f of FILTERS) if (filters.includes(f.key) && !f.test(i)) return false;
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return true;
  const hay = [i.name, i.nameAm, i.description, i.descriptionAm, sectionText].filter(Boolean).join(" ").toLowerCase();
  return words.every((w) => hay.includes(w));
}

/** "Choose 1", "Up to 2", "Optional". */
export function groupHint(g: PublicOptionGroup, t: Words) {
  if (g.required) return t.choose(Math.max(1, g.min));
  return g.max > 1 ? t.upTo(g.max) : t.optional;
}

// ---------- Photos (Cloudinary sizes them; other hosts are used as they are)

const UPLOAD = "/image/upload/";

/** A cropped photo `w`×`h` CSS pixels, sharp on 2× screens. */
export function crop(url: string, w: number, h: number) {
  if (!url.includes(UPLOAD)) return { src: url };
  const at = (k: number) => url.replace(UPLOAD, `${UPLOAD}f_auto,q_auto,c_fill,g_auto,w_${w * k},h_${h * k}/`);
  return { src: at(1), srcSet: `${at(1)} 1x, ${at(2)} 2x` };
}

/** A photo that fills its box at several widths; the browser picks by `sizes`. */
export function wide(url: string, ratio: number, widths: number[]) {
  if (!url.includes(UPLOAD)) return { src: url };
  const at = (w: number) => url.replace(UPLOAD, `${UPLOAD}f_auto,q_auto,c_fill,g_auto,w_${w},h_${Math.round(w / ratio)}/`);
  return { src: at(widths[0]), srcSet: widths.map((w) => `${at(w)} ${w}w`).join(", ") };
}
