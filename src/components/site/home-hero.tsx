import Link from "next/link";
import { Arrow } from "./icons";
import { Img } from "./img";
import { Rich } from "./parts";

// The home page hero, on its own so its design can be swapped without touching
// the rest of the page. `data-hero` makes the header transparent over it.

export function HomeHero({
  image,
  eyebrow,
  title,
  body,
  primary,
  secondary,
  caption,
}: {
  image: string;
  eyebrow: string;
  title: string;
  body: string;
  primary: { href: string; label: string };
  secondary: { href: string; label: string };
  caption: string;
}) {
  return (
    <section data-hero className="relative isolate flex min-h-[92svh] items-end overflow-hidden bg-forest-950 text-paper">
      <div className="hero-photo hero-zoom absolute inset-0 -z-10">
        <Img src={image} fill priority sizes="100vw" className="object-cover object-[50%_40%]" />
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgb(7_29_23/0.55)_0%,rgb(7_29_23/0.05)_30%,rgb(7_29_23/0.25)_55%,rgb(7_29_23/0.88)_100%)]" />
      </div>
      <div className="wrap pt-[calc(var(--header-h)+3rem)] pb-10 md:pb-14">
        <div className="hero-in max-w-[64rem]">
          <p className="eyebrow text-paper/75!">{eyebrow}</p>
          <h1 className="mt-6 font-display text-display-xl text-balance">
            <Rich text={title} />
          </h1>
          <p className="mt-8 max-w-xl text-lead text-paper/85">{body}</p>
          <div className="mt-10 flex flex-wrap gap-3">
            <Link href={primary.href} className="btn btn-light">
              {primary.label} <Arrow />
            </Link>
            <Link href={secondary.href} className="btn btn-outline text-paper">
              {secondary.label}
            </Link>
          </div>
        </div>
        <div className="mt-12 flex items-end justify-between gap-6 border-t border-white/20 pt-5 text-xs text-paper/70 md:mt-16">
          <p>{caption}</p>
        </div>
      </div>
    </section>
  );
}
