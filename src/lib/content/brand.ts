import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { settingRepo } from "@/lib/db";

// The logo, editable in the admin (Website → Brand).
//   style "mono": a one-colour logo (transparent PNG or SVG) recoloured to fit
//                 the background: white over photos, ink on paper.
//   style "original": shown exactly as uploaded.

export const BRAND_TAG = "brand";

export type Brand = { logo: string; logoWidth: number; logoHeight: number; style: "mono" | "original" };

export const DEFAULT_BRAND: Brand = { logo: "/brand/eset-logo.png", logoWidth: 1400, logoHeight: 533, style: "mono" };

export async function getBrand(): Promise<Brand> {
  "use cache";
  cacheLife("max");
  cacheTag(BRAND_TAG);
  const row = await (await settingRepo()).findOneBy({ key: "brand" });
  const v = (row?.value ?? {}) as Partial<Brand>;
  return v.logo ? { ...DEFAULT_BRAND, ...v } : DEFAULT_BRAND;
}
