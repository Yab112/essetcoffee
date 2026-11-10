import { EntitySchema } from "typeorm";
import type { Branch, BranchArea, BranchTable } from "@eset/shared/types/locations";

export * from "@eset/shared/types/locations";

// Branches → rooms/areas → tables, for the table QR codes. Deleting a branch
// deletes its rooms and tables; responses keep the names they were given
// (feedback.branch_name …) and their ids become empty.

export const BranchEntity = new EntitySchema<Branch>({
  name: "Branch",
  tableName: "branches",
  columns: {
    id: { type: "uuid", primary: true, generated: "uuid" },
    name: { type: "varchar", length: 80 },
    nameAm: { type: "varchar", length: 80, nullable: true, name: "name_am" },
    active: { type: "boolean", default: true },
    sortOrder: { type: "int", default: 0, name: "sort_order" },
    createdAt: { type: "timestamptz", createDate: true, name: "created_at" },
  },
  indices: [{ name: "idx_branches_order", columns: ["sortOrder"] }],
});

export const BranchAreaEntity = new EntitySchema<BranchArea>({
  name: "BranchArea",
  tableName: "branch_areas",
  columns: {
    id: { type: "uuid", primary: true, generated: "uuid" },
    branchId: { type: "uuid", name: "branch_id" },
    name: { type: "varchar", length: 80 },
    nameAm: { type: "varchar", length: 80, nullable: true, name: "name_am" },
    active: { type: "boolean", default: true },
    sortOrder: { type: "int", default: 0, name: "sort_order" },
    createdAt: { type: "timestamptz", createDate: true, name: "created_at" },
  },
  relations: {
    branch: { type: "many-to-one", target: "Branch", joinColumn: { name: "branch_id" }, onDelete: "CASCADE" },
  },
  indices: [{ name: "idx_branch_areas_branch", columns: ["branchId", "sortOrder"] }],
});

export const BranchTableEntity = new EntitySchema<BranchTable>({
  name: "BranchTable",
  tableName: "branch_tables",
  columns: {
    id: { type: "uuid", primary: true, generated: "uuid" },
    areaId: { type: "uuid", name: "area_id" },
    label: { type: "varchar", length: 40 },
    labelAm: { type: "varchar", length: 40, nullable: true, name: "label_am" },
    code: { type: "varchar", length: 16, unique: true },
    active: { type: "boolean", default: true },
    sortOrder: { type: "int", default: 0, name: "sort_order" },
    createdAt: { type: "timestamptz", createDate: true, name: "created_at" },
  },
  relations: {
    area: { type: "many-to-one", target: "BranchArea", joinColumn: { name: "area_id" }, onDelete: "CASCADE" },
  },
  indices: [{ name: "idx_branch_tables_area", columns: ["areaId", "sortOrder"] }],
});
