import { EntitySchema } from "typeorm";
import type { MenuSection, MenuItem, MenuOptionGroup } from "@eset/core/types/menu";

export * from "@eset/core/types/menu";

// Schema sync runs in production too: only ever add columns here, nullable or
// with a default. Never rename or drop one.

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
    noteAm: { type: "varchar", length: 200, nullable: true, name: "note_am" },
    photo: { type: "text", nullable: true },
    hours: { type: "jsonb", nullable: true },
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
    details: { type: "text", nullable: true },
    detailsAm: { type: "text", nullable: true, name: "details_am" },
    price: { type: "numeric", precision: 10, scale: 2, nullable: true, transformer: money },
    variants: { type: "jsonb", default: () => "'[]'" },
    promoPrice: { type: "numeric", precision: 10, scale: 2, nullable: true, transformer: money, name: "promo_price" },
    promoFrom: { type: "date", nullable: true, name: "promo_from" },
    promoTo: { type: "date", nullable: true, name: "promo_to" },
    tags: { type: "varchar", array: true, default: () => "'{}'" },
    photo: { type: "text", nullable: true },
    photos: { type: "text", array: true, default: () => "'{}'" },
    optionGroupIds: { type: "uuid", array: true, default: () => "'{}'", name: "option_group_ids" },
    allergens: { type: "varchar", array: true, default: () => "'{}'" },
    spiceLevel: { type: "smallint", default: 0, name: "spice_level" },
    calories: { type: "int", nullable: true },
    caffeine: { type: "varchar", length: 8, nullable: true },
    originId: { type: "uuid", nullable: true, name: "origin_id" },
    roast: { type: "varchar", length: 8, nullable: true },
    temperature: { type: "varchar", length: 8, nullable: true },
    featured: { type: "boolean", default: false },
    availableFrom: { type: "date", nullable: true, name: "available_from" },
    availableTo: { type: "date", nullable: true, name: "available_to" },
    hours: { type: "jsonb", nullable: true },
    prepMinutes: { type: "smallint", nullable: true, name: "prep_minutes" },
    pairingIds: { type: "uuid", array: true, default: () => "'{}'", name: "pairing_ids" },
    // staff only: never in the guest menu (see lib/data/menu-public.ts)
    code: { type: "varchar", length: 40, nullable: true },
    costPrice: { type: "numeric", precision: 10, scale: 2, nullable: true, transformer: money, name: "cost_price" },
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

export const MenuOptionGroupEntity = new EntitySchema<MenuOptionGroup>({
  name: "MenuOptionGroup",
  tableName: "menu_option_groups",
  columns: {
    id: { type: "uuid", primary: true, generated: "uuid" },
    name: { type: "varchar", length: 80 },
    nameAm: { type: "varchar", length: 80, nullable: true, name: "name_am" },
    required: { type: "boolean", default: false },
    min: { type: "smallint", default: 0 },
    max: { type: "smallint", default: 1 },
    choices: { type: "jsonb", default: () => "'[]'" },
    sortOrder: { type: "int", default: 0, name: "sort_order" },
    createdAt: { type: "timestamptz", createDate: true, name: "created_at" },
    updatedAt: { type: "timestamptz", updateDate: true, name: "updated_at" },
  },
  indices: [{ name: "idx_menu_option_groups_order", columns: ["sortOrder"] }],
});
