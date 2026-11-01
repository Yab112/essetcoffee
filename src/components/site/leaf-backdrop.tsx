import Image from "next/image";
import { PHOTOS } from "@/lib/photos";

/**
 * A real photograph of coffee leaves and branches, printed in the brand green
 * (luminosity blend over dark green) as a section background. Place inside a
 * `relative isolate` dark section. Fades in from the top so it continues the
 * photo hero above it without a seam.
 */
export function LeafBackdrop({ src = PHOTOS.cherriesBranch, strength = 0.45 }: { src?: string; strength?: number }) {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden bg-forest-950">
      <Image
        src={src}
        alt=""
        fill
        sizes="100vw"
        className="object-cover mix-blend-luminosity"
        style={{ opacity: strength }}
      />
      <div className="absolute inset-0 bg-[linear-gradient(180deg,var(--color-forest-950)_0%,rgb(7_29_23/0.55)_35%,rgb(7_29_23/0.75)_100%)]" />
    </div>
  );
}
