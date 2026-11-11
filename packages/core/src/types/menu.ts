// The café menu: sections (Hot drinks, Breakfast…) holding items. Managed in
// Admin → Café → Menu; shown to guests at /menu (the table QR code). English
// and Amharic only: it is a menu for the café in Ethiopia.

export type MenuVariant = {
  label: string;
  labelAm?: string | null;
  price: number;
  calories?: number | null;
};

/**
 * When something is served, in café time (Africa/Addis_Ababa).
 * `days`: 0 = Sunday … 6 = Saturday. `from`/`to`: "HH:MM", 24-hour.
 * `to` earlier than `from` means it runs past midnight.
 */
export type MenuHours = { days: number[]; from: string; to: string };

export const CAFFEINE_LEVELS = ["none", "low", "medium", "high"] as const;
export type Caffeine = (typeof CAFFEINE_LEVELS)[number];

export const ROASTS = ["light", "medium", "dark"] as const;
export type Roast = (typeof ROASTS)[number];

export const TEMPERATURES = ["hot", "iced", "both"] as const;
export type Temperature = (typeof TEMPERATURES)[number];

export type MenuSection = {
  id: string;
  name: string;
  nameAm: string | null;
  note: string | null;
  noteAm: string | null;
  /** Cover photo shown above the section. */
  photo: string | null;
  /** Serving hours; null = whenever the café is open. */
  hours: MenuHours | null;
  visible: boolean;
  sortOrder: number;
  createdAt: Date;
};

export type MenuItem = {
  id: string;
  sectionId: string;
  name: string;
  nameAm: string | null;
  /** The short one-liner under the name. */
  description: string | null;
  descriptionAm: string | null;
  /** The long text in the item sheet. */
  details: string | null;
  detailsAm: string | null;
  /** Birr. Null when the item is priced only by its variants. */
  price: number | null;
  /** Sizes with their own price (Small / Large, Single / Double). */
  variants: MenuVariant[];
  /** Offer price for single-price items, between the two dates (inclusive). */
  promoPrice: number | null;
  promoFrom: string | null;
  promoTo: string | null;
  tags: string[];
  /** Old single photo. Kept as a fallback; new saves also write photos[0] here. */
  photo: string | null;
  /** Photos in order; the first is the cover. */
  photos: string[];
  optionGroupIds: string[];
  allergens: string[];
  /** 0 = not spicy … 3 = very spicy. */
  spiceLevel: number;
  calories: number | null;
  caffeine: Caffeine | null;
  /** Coffee region (Website → Origins). */
  originId: string | null;
  roast: Roast | null;
  temperature: Temperature | null;
  featured: boolean;
  /** Seasonal: shown to guests only between these dates (inclusive). */
  availableFrom: string | null;
  availableTo: string | null;
  /** Only served at these times. */
  hours: MenuHours | null;
  prepMinutes: number | null;
  /** "Goes well with": other item ids. */
  pairingIds: string[];
  /** Staff only: till or recipe code. Never sent to guests. */
  code: string | null;
  /** Staff only: what the item costs to make, in Birr. Never sent to guests. */
  costPrice: number | null;
  /** Off = sold out today: still listed, marked unavailable. */
  available: boolean;
  /** Off = hidden from the guest menu. */
  visible: boolean;
  sortOrder: number;
  createdAt: Date;
  updatedAt: Date;
  section?: MenuSection;
};

export type MenuChoice = { label: string; labelAm?: string | null; priceDelta: number };

/** A reusable set of choices ("Milk", "Extra shot") that items point to. */
export type MenuOptionGroup = {
  id: string;
  name: string;
  nameAm: string | null;
  required: boolean;
  min: number;
  max: number;
  choices: MenuChoice[];
  sortOrder: number;
  createdAt: Date;
  updatedAt: Date;
};

/** The settings row with key "menu". */
export type MenuSettings = {
  /** Shown at the bottom of the guest menu when set (a VAT note, for example). */
  footerNote: string | null;
  footerNoteAm: string | null;
  /** "HH:MM" café time: every sold-out item becomes available again once a day. Null = off. */
  soldOutResetAt: string | null;
};

export const DEFAULT_MENU_SETTINGS: MenuSettings = { footerNote: null, footerNoteAm: null, soldOutResetAt: null };

// ---------- What guests receive (no staff-only fields) ----------

export type PublicOptionGroup = Pick<MenuOptionGroup, "id" | "name" | "nameAm" | "required" | "min" | "max" | "choices">;

export type PublicOrigin = { slug: string; name: string; nameAm: string | null };

export type PublicMenuItem = Pick<
  MenuItem,
  | "id"
  | "sectionId"
  | "name"
  | "nameAm"
  | "description"
  | "descriptionAm"
  | "details"
  | "detailsAm"
  | "price"
  | "variants"
  | "promoPrice"
  | "promoFrom"
  | "promoTo"
  | "tags"
  | "photo"
  | "photos"
  | "allergens"
  | "spiceLevel"
  | "calories"
  | "caffeine"
  | "roast"
  | "temperature"
  | "featured"
  | "availableFrom"
  | "availableTo"
  | "hours"
  | "prepMinutes"
  | "pairingIds"
  | "available"
> & { optionGroups: PublicOptionGroup[]; origin: PublicOrigin | null };

export type PublicMenuSection = Pick<MenuSection, "id" | "name" | "nameAm" | "note" | "noteAm" | "photo" | "hours"> & { items: PublicMenuItem[] };

export type PublicMenuSettings = Pick<MenuSettings, "footerNote" | "footerNoteAm">;
