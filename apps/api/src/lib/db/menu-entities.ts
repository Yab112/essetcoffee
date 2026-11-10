import { EntitySchema } from "typeorm";
import type { MenuSection, MenuItem } from "@eset/shared/types/menu";

export * from "@eset/shared/types/menu";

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
