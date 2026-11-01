import { cn } from "@/lib/utils";

// White-on-transparent artwork used as a CSS mask, so the logo takes the
// current text colour (white over photos, ink on paper).
function Masked({ src, label, className }: { src: string; label?: string; className?: string }) {
  const mask = `url(${src}) center / contain no-repeat`;
  return (
    <span
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={cn("inline-block shrink-0 bg-current", className)}
      style={{ mask, WebkitMask: mask }}
    />
  );
}

export function Logo({ className, label = "Eset Coffee" }: { className?: string; label?: string }) {
  return <Masked src="/brand/eset-logo.png" label={label} className={cn("aspect-[1400/533]", className)} />;
}

export function Mark({ className, label }: { className?: string; label?: string }) {
  return <Masked src="/brand/eset-mark.png" label={label} className={cn("aspect-[97/100]", className)} />;
}
