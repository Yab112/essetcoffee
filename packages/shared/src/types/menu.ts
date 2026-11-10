// The café menu: sections (Hot drinks, Breakfast…) holding items. Managed in
// Admin → Café → Menu; shown to guests at /menu (the table QR code). English
// and Amharic only: it is a menu for the café in Ethiopia.

export type MenuVariant = { label: string; price: number };

export type MenuSection = {
  id: string;
  name: string;
  nameAm: string | null;
  note: string | null;
  visible: boolean;
  sortOrder: number;
  createdAt: Date;
};

export type MenuItem = {
  id: string;
  sectionId: string;
  name: string;
  nameAm: string | null;
  description: string | null;
  descriptionAm: string | null;
  /** Birr. Null when the item is priced only by its variants. */
  price: number | null;
  /** Sizes or options with their own price (Small / Large, Single / Double). */
  variants: MenuVariant[];
  tags: string[];
  photo: string | null;
  /** Off = sold out today: still listed, marked unavailable. */
  available: boolean;
  /** Off = hidden from the guest menu. */
  visible: boolean;
  sortOrder: number;
  createdAt: Date;
  updatedAt: Date;
  section?: MenuSection;
};

/** numeric(10,2) comes back from Postgres as a string. */
