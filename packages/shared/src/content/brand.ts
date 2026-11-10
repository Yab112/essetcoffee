// The logo, editable in the admin (Website → Brand).
//   style "mono": a one-colour logo (transparent PNG or SVG) recoloured to fit
//                 the background: white over photos, ink on paper.
//   style "original": shown exactly as uploaded.

export const BRAND_TAG = "brand";

export type Brand = { logo: string; logoWidth: number; logoHeight: number; style: "mono" | "original" };

export const DEFAULT_BRAND: Brand = { logo: "/brand/eset-logo.png", logoWidth: 1400, logoHeight: 533, style: "mono" };
