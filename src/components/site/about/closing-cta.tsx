import Link from "next/link";
import { Arrow } from "@/components/site/icons";
import { Rich } from "@/components/site/parts";

/** Parchment band that closes the page: samples first, a meeting second. */
export function ClosingCta({
  title,
  body,
  primary,
  secondary,
  officesLabel,
  cities,
}: {
  title: string;
  body: string;
  primary: { href: string; label: string };
  secondary: { href: string; label: string };
  officesLabel: string;
  cities: string[];
}) {
  return (
    <section className="border-t border-line bg-cream" aria-labelledby="about-cta">
      <div className="wrap grid gap-10 py-16 md:grid-cols-12 md:items-end md:gap-8 md:py-24">
        <div className="reveal md:col-span-8">
          <h2 id="about-cta" className="font-display text-display-lg text-balance">
            <Rich text={title} />
          </h2>
          <p className="mt-6 max-w-xl text-lead text-ink-soft">{body}</p>
          <div className="mt-10 flex flex-wrap gap-3">
            <Link href={primary.href} className="btn btn-primary">
              {primary.label} <Arrow />
            </Link>
            <Link href={secondary.href} className="btn btn-outline">
              {secondary.label} <Arrow />
            </Link>
          </div>
        </div>
        {cities.length > 0 && (
          <div className="reveal border-t border-ink/40 pt-5 md:col-span-3 md:col-start-10">
            <p className="eyebrow">{officesLabel}</p>
            <ul className="mt-4 space-y-1">
              {cities.map((c) => (
                <li key={c} className="font-display text-[1.9rem] leading-tight">
                  {c}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}
