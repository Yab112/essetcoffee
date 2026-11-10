import { requireStaff } from "@api/lib/access/staff";
import { areaRepo, branchRepo, getDb, tableRepo } from "@api/lib/db";
import type { Branch, BranchArea, BranchTable } from "@api/lib/db/location-entities";
import { TAGS } from "@eset/shared/cache-tags";
import { cleanTableCode, type PublicTable } from "@eset/shared/locations";

// Branches → rooms/areas → tables (Admin → Guest feedback → Locations), and
// the lookup behind the table QR codes.

export const LOCATIONS_TAG = TAGS.locations;

export type TableWithCount = BranchTable & { responses: number };
export type AreaWithTables = BranchArea & { responses: number; tables: TableWithCount[] };
export type BranchWithAreas = Branch & { responses: number; areas: AreaWithTables[] };

/** Every branch with its rooms and tables in display order, and how many responses each has. */
export async function listLocations(): Promise<BranchWithAreas[]> {
  await requireStaff("feedback.view");
  const order = { sortOrder: "ASC", createdAt: "ASC" } as const;
  const [branches, areas, tables, counts] = await Promise.all([
    (await branchRepo()).find({ order }),
    (await areaRepo()).find({ order }),
    (await tableRepo()).find({ order }),
    (await getDb()).query(
      `SELECT branch_id AS "branchId", area_id AS "areaId", table_id AS "tableId", COUNT(*)::int AS count
       FROM feedback WHERE branch_id IS NOT NULL OR area_id IS NOT NULL OR table_id IS NOT NULL
       GROUP BY branch_id, area_id, table_id`,
    ) as Promise<{ branchId: string | null; areaId: string | null; tableId: string | null; count: number }[]>,
  ]);
  const sum = (key: "branchId" | "areaId" | "tableId", id: string) => counts.reduce((n, c) => (c[key] === id ? n + c.count : n), 0);
  // Plain JSON: dates as strings for the admin's client components.
  return JSON.parse(
    JSON.stringify(
      branches.map((b) => ({
        ...b,
        responses: sum("branchId", b.id),
        areas: areas
          .filter((a) => a.branchId === b.id)
          .map((a) => ({
            ...a,
            responses: sum("areaId", a.id),
            tables: tables.filter((t) => t.areaId === a.id).map((t) => ({ ...t, responses: sum("tableId", t.id) })),
          })),
      })),
    ),
  );
}

/** The active table, room and branch behind a QR code, or null. */
export async function findActiveTable(raw: string | null | undefined) {
  const code = cleanTableCode(raw);
  if (!code) return null;
  const table = await (await tableRepo()).findOne({ where: { code, active: true }, relations: { area: { branch: true } } });
  const area = table?.area;
  const branch = area?.branch;
  if (!table || !area?.active || !branch?.active) return null;
  return { table, area, branch };
}

/**
 * Public: what the guest form shows for `/feedback?t=<code>` ("Table 12 ·
 * Garden · Bole"). Null for an unknown or switched-off code. The website
 * caches it under the "locations" tag.
 */
export async function getTableByCode(code: string): Promise<PublicTable | null> {
  const found = await findActiveTable(code);
  if (!found) return null;
  const { table, area, branch } = found;
  return {
    code: table.code,
    table: { label: table.label, labelAm: table.labelAm },
    area: { name: area.name, nameAm: area.nameAm },
    branch: { name: branch.name, nameAm: branch.nameAm },
  };
}
