import { cn } from "@/lib/utils";

export const BUSINESS_NAME = process.env.NEXT_PUBLIC_BUSINESS_NAME ?? "Eset Coffee";

// The logo files are white-on-transparent; using them as a CSS mask lets the
// artwork take the current text color, so it follows light/dark themes.
function Masked({ src, label, className }: { src: string; label?: string; className?: string }) {
  return (
    <span
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={cn("inline-block shrink-0 bg-current", className)}
      style={{
        maskImage: `url(${src})`,
        maskSize: "contain",
        maskRepeat: "no-repeat",
        maskPosition: "center",
        WebkitMaskImage: `url(${src})`,
        WebkitMaskSize: "contain",
        WebkitMaskRepeat: "no-repeat",
        WebkitMaskPosition: "center",
      }}
    />
  );
}

/** Arch emblem (sun, coffee bean, flower and hand). Aspect ratio ≈ 1:1. */
export function BrandMark({ className, label }: { className?: string; label?: string }) {
  return <Masked src="/brand/eset-mark.png" label={label} className={cn("aspect-[97/100]", className)} />;
}

/** Full "Eset [emblem] Coffee" lockup. Aspect ratio ≈ 2.6:1. */
export function BrandLogo({ className, label = BUSINESS_NAME }: { className?: string; label?: string }) {
  return <Masked src="/brand/eset-logo.png" label={label} className={cn("aspect-[1400/533]", className)} />;
}
