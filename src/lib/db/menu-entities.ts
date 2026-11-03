import { EntitySchema } from "typeorm";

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
const money = {
  to: (v: number | null | undefined) => v,
  from: (v: string | null) => (v == null ? null : Number(v)),
};

export const MenuSectionEntity = new EntitySchema<MenuSection>({
  name: "MenuSection",
  tableName: "menu_sections",
  columns: {
    id: { type: "uuid", primary: true, generated: "uuid" },
    name: { type: "varchar", length: 80 },
    nameAm: { type: "varchar", length: 80, nullable: true, name: "name_am" },
    note: { type: "varchar", length: 200, nullable: true },
    visible: { type: "boolean", default: true },
    sortOrder: { type: "int", default: 0, name: "sort_order" },
    createdAt: { type: "timestamptz", createDate: true, name: "created_at" },
  },
  indices: [{ name: "idx_menu_sections_order", columns: ["sortOrder"] }],
});

export const MenuItemEntity = new EntitySchema<MenuItem>({
  name: "MenuItem",
  tableName: "menu_items",
  columns: {
    id: { type: "uuid", primary: true, generated: "uuid" },
    sectionId: { type: "uuid", name: "section_id" },
    name: { type: "varchar", length: 120 },
    nameAm: { type: "varchar", length: 120, nullable: true, name: "name_am" },
    description: { type: "varchar", length: 400, nullable: true },
    descriptionAm: { type: "varchar", length: 400, nullable: true, name: "description_am" },
    price: { type: "numeric", precision: 10, scale: 2, nullable: true, transformer: money },
    variants: { type: "jsonb", default: () => "'[]'" },
    tags: { type: "varchar", array: true, default: () => "'{}'" },
    photo: { type: "text", nullable: true },
    available: { type: "boolean", default: true },
    visible: { type: "boolean", default: true },
    sortOrder: { type: "int", default: 0, name: "sort_order" },
    createdAt: { type: "timestamptz", createDate: true, name: "created_at" },
    updatedAt: { type: "timestamptz", updateDate: true, name: "updated_at" },
  },
  relations: {
    // deleting a section deletes its items
    section: { type: "many-to-one", target: "MenuSection", joinColumn: { name: "section_id" }, onDelete: "CASCADE" },
  },
  indices: [{ name: "idx_menu_items_section", columns: ["sectionId", "sortOrder"] }],
});
