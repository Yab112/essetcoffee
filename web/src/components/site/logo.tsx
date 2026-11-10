import { cn } from "@eset/ui/utils";

// The site logo, set in the admin (Website → Brand). A "mono" logo is used as
// a CSS mask, so it takes the current text colour (white over photos, ink on
// paper); an "original" logo is shown exactly as uploaded.

export type LogoBrand = { logo: string; logoWidth: number; logoHeight: number; style: "mono" | "original" };

const FALLBACK: LogoBrand = { logo: "/brand/eset-logo.png", logoWidth: 1400, logoHeight: 533, style: "mono" };

/** `label` is the site name from the admin (Page text → Site name & search); always pass it. */
export function Logo({ className, label, brand = FALLBACK }: { className?: string; label: string; brand?: LogoBrand }) {
  const ratio = `${brand.logoWidth || 1400} / ${brand.logoHeight || 533}`;
  if (brand.style === "original")
    // eslint-disable-next-line @next/next/no-img-element -- small logo of arbitrary size from the admin
    return <img src={brand.logo} alt={label} className={cn("w-auto shrink-0 object-contain", className)} style={{ aspectRatio: ratio }} />;
  const mask = `url(${brand.logo}) center / contain no-repeat`;
  return (
    <span
      role="img"
      aria-label={label}
      className={cn("inline-block shrink-0 bg-current", className)}
      style={{ mask, WebkitMask: mask, aspectRatio: ratio }}
    />
  );
}
