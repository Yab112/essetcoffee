import { cn } from "@eset/ui/utils";

// The business logo and name as set on the Brand page. Plain component (no
// data fetching) so the client shell and server pages can both render it.

import type { AdminBrand } from "@eset/core/types/admin";
export type { AdminBrand };

/** The uploaded logo: recoloured to the current text colour ("mono") or as uploaded ("original"). */
export function BrandLogoView({ brand, className }: { brand: AdminBrand; className?: string }) {
  const ratio = `${brand.logoWidth} / ${brand.logoHeight}`;
  if (brand.style === "original")
    // eslint-disable-next-line @next/next/no-img-element -- uploaded logo of unknown size
    return <img src={brand.logo} alt={brand.name} className={cn("w-auto shrink-0", className)} style={{ aspectRatio: ratio }} />;
  const mask = `url(${brand.logo}) center / contain no-repeat`;
  return (
    <span
      role="img"
      aria-label={brand.name}
      className={cn("inline-block shrink-0 bg-current", className)}
      style={{ aspectRatio: ratio, mask, WebkitMask: mask }}
    />
  );
}
