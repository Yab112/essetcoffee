import { Img } from "./img";

/**
 * A real photograph of coffee leaves and branches, printed in the brand green
 * (luminosity blend over the logo green) as a section background. Place inside
 * a `relative isolate` section. Fades in from the top so it continues the
 * photo hero above it without a seam.
 */
export function LeafBackdrop({ src, strength = 0.7 }: { src: string; strength?: number }) {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden bg-forest">
      <Img src={src} fill quality={55} sizes="100vw" className="object-cover mix-blend-luminosity" style={{ opacity: strength }} />
      <div className="absolute inset-0 bg-[linear-gradient(180deg,var(--color-forest-950)_0%,rgb(11_43_34/0.55)_40%,rgb(11_43_34/0.7)_100%)]" />
    </div>
  );
}
