import "server-only";
import { op } from "@/lib/api";
import type * as M from "@api/lib/data/locations";

// Reads from the API (apps/api/src/lib/data/locations.ts).
export const listLocations = op<typeof M.listLocations>("lib/data/locations#listLocations");
export type { AreaWithTables, BranchWithAreas, TableWithCount } from "@api/lib/data/locations";
