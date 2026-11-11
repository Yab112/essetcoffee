// Café menu helpers shared by the admin, the guest menu and the server actions.
// No database imports here: client components use it.

import type { Caffeine, MenuVariant, Roast, Temperature } from "./types/menu";

export type MenuPrice = { price: number | null; variants: Pick<MenuVariant, "label" | "price">[] };

type Label = { key: string; label: string; am: string };

/** Labels guests see next to an item. `kind: "diet"` ones are also guest filters. */
export const MENU_TAGS: (Label & { kind: "label" | "diet" })[] = [
  { key: "popular", label: "Popular", am: "ተወዳጅ", kind: "label" },
  { key: "new", label: "New", am: "አዲስ", kind: "label" },
  { key: "house", label: "House special", am: "የቤቱ ልዩ", kind: "label" },
  { key: "fasting", label: "Fasting", am: "የጾም", kind: "diet" },
  { key: "vegetarian", label: "Vegetarian", am: "ያለ ሥጋ", kind: "diet" },
  { key: "vegan", label: "Vegan", am: "ቪጋን", kind: "diet" },
  { key: "gluten_free", label: "Gluten-free", am: "ከግሉተን ነጻ", kind: "diet" },
  // Kept for older items; new items use the spice level, which also sets this tag.
  { key: "spicy", label: "Spicy", am: "ቅመም ያለው", kind: "diet" },
];

export const LABEL_TAGS = MENU_TAGS.filter((t) => t.kind === "label");
export const DIET_TAGS = MENU_TAGS.filter((t) => t.kind === "diet" && t.key !== "spicy");

/** The fixed allergen list. */
export const ALLERGENS: Label[] = [
  { key: "milk", label: "Milk", am: "ወተት" },
  { key: "egg", label: "Egg", am: "እንቁላል" },
  { key: "gluten", label: "Gluten", am: "ግሉተን" },
  { key: "nuts", label: "Nuts", am: "ለውዝ" },
  { key: "peanuts", label: "Peanuts", am: "ኦቾሎኒ" },
  { key: "soy", label: "Soy", am: "አኩሪ አተር" },
  { key: "sesame", label: "Sesame", am: "ሰሊጥ" },
  { key: "fish", label: "Fish", am: "ዓሣ" },
];
export const ALLERGEN_KEYS = ALLERGENS.map((a) => a.key);

export const SPICE_LEVELS: Label[] = [
  { key: "0", label: "Not spicy", am: "ቅመም የሌለው" },
  { key: "1", label: "Mild", am: "ትንሽ ቅመም" },
  { key: "2", label: "Medium", am: "መካከለኛ ቅመም" },
  { key: "3", label: "Hot", am: "ብዙ ቅመም" },
];

export const CAFFEINE_LABELS: Record<Caffeine, { label: string; am: string }> = {
  none: { label: "No caffeine", am: "ካፌይን የለውም" },
  low: { label: "Low caffeine", am: "ትንሽ ካፌይን" },
  medium: { label: "Medium caffeine", am: "መካከለኛ ካፌይን" },
  high: { label: "High caffeine", am: "ብዙ ካፌይን" },
};

export const ROAST_LABELS: Record<Roast, { label: string; am: string }> = {
  light: { label: "Light roast", am: "በቀላሉ የተቆላ" },
  medium: { label: "Medium roast", am: "መካከለኛ የተቆላ" },
  dark: { label: "Dark roast", am: "በደንብ የተቆላ" },
};

export const TEMPERATURE_LABELS: Record<Temperature, { label: string; am: string }> = {
  hot: { label: "Hot", am: "ትኩስ" },
  iced: { label: "Iced", am: "በበረዶ" },
  both: { label: "Hot or iced", am: "ትኩስ ወይም በበረዶ" },
};

export const labelOf = (list: Label[], key: string, lang: "en" | "am" = "en") => {
  const l = list.find((x) => x.key === key);
  return l ? (lang === "am" ? l.am : l.label) : key;
};

/** "60 Br", "60.50 Br": no ".00". */
export const birr = (n: number) => `${n.toLocaleString("en-US", { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 })} Br`;

/** "+20 Br", "−5 Br", or "" for no change. */
export const birrDelta = (n: number) => (n === 0 ? "" : `${n > 0 ? "+" : "−"}${birr(Math.abs(n))}`);

/** "60 Br", or "Small 60 Br · Large 80 Br" when the item has sizes. */
export function priceText(i: MenuPrice) {
  if (i.variants.length) return i.variants.map((v) => `${v.label} ${birr(v.price)}`).join(" · ");
  return i.price == null ? "—" : birr(i.price);
}

/** The lowest price: the single price, or the cheapest size. */
export function fromPrice(i: MenuPrice): number | null {
  if (i.variants.length) return Math.min(...i.variants.map((v) => v.price));
  return i.price;
}

/** Photos in order, falling back to the old single photo. */
export const itemPhotos = (i: { photos?: string[] | null; photo?: string | null }) => (i.photos?.length ? i.photos : i.photo ? [i.photo] : []);

/** Spicy by level, or by the older "spicy" tag. */
export const spiceOf = (i: { spiceLevel?: number | null; tags: string[] }) => i.spiceLevel || (i.tags.includes("spicy") ? 1 : 0);
