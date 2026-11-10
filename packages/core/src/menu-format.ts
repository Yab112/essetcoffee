// Café menu helpers shared by the admin, the guest menu and the server actions.
// No database imports here: client components use it.

export type MenuPrice = { price: number | null; variants: { label: string; price: number }[] };

/** Labels guests see next to an item. */
export const MENU_TAGS: { key: string; label: string; am: string }[] = [
  { key: "popular", label: "Popular", am: "ተወዳጅ" },
  { key: "new", label: "New", am: "አዲስ" },
  { key: "house", label: "House special", am: "የቤቱ ልዩ" },
  { key: "fasting", label: "Fasting (vegan)", am: "የጾም" },
  { key: "vegetarian", label: "Vegetarian", am: "ያለ ሥጋ" },
  { key: "spicy", label: "Spicy", am: "ቅመም ያለው" },
];

export const birr = (n: number) => `${n.toLocaleString("en-US", { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 })} Br`;

/** "60 Br", or "Small 60 Br · Large 80 Br" when the item has sizes. */
export function priceText(i: MenuPrice) {
  if (i.variants.length) return i.variants.map((v) => `${v.label} ${birr(v.price)}`).join(" · ");
  return i.price == null ? "—" : birr(i.price);
}
