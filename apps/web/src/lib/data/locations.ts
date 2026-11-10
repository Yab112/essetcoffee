import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { TAGS } from "@eset/shared/cache-tags";
import { cleanTableCode } from "@eset/shared/locations";
import { read } from "@/lib/api";
import type * as M from "@api/lib/data/locations";

/**
 * The table behind a QR code (/feedback?t=<code>), for the chip on the form.
 * Null for no code, a malformed one, or one the API doesn't know or has
 * switched off. Cached per code until the admin changes a location.
 */
export async function getTableByCode(raw: string | string[] | undefined) {
  const code = cleanTableCode(raw);
  return code ? cachedTable(code) : null;
}

async function cachedTable(code: string) {
  "use cache";
  cacheLife("max");
  cacheTag(TAGS.locations);
  return read<typeof M.getTableByCode>("lib/data/locations#getTableByCode", [code]);
}
