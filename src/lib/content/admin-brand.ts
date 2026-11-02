import "server-only";
import type { AdminBrand } from "@/components/admin/brand-view";
import { getBrand } from "./brand";
import { getSiteName } from "./site-name";

/** Logo + business name for the admin chrome and sign-in screens. Both reads are cached. */
export async function getAdminBrand(): Promise<AdminBrand> {
  const [brand, name] = await Promise.all([getBrand(), getSiteName()]);
  return { ...brand, name };
}
