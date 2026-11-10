import type { AdminBrand } from "@eset/shared/types/admin";
import { getBrand } from "@api/lib/content/brand";
import { getSiteName } from "@api/lib/content/site-name";

/** Logo + business name for the admin chrome and sign-in screens. Both reads are cached. */
export async function getAdminBrand(): Promise<AdminBrand> {
  const [brand, name] = await Promise.all([getBrand(), getSiteName()]);
  return { ...brand, name };
}
