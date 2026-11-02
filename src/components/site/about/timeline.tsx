import Link from "next/link";
import { Rich } from "@/components/site/parts";
import "./about.css";

export type Milestone = { year: string; text: string; place?: string | null; href?: string };

const sortKey = (year: string) => {
  const n = Number(/\d{4}/.exec(year)?.[0]);
  return Number.isFinite(n) && n > 0 ? n : 99999;
};

/**
 * A horizontal ledger of years, oldest first. In Arabic the list simply flows
 * right to left, so 2004 sits at the reading start. On phones the row scrolls
 * inside its own box; the page itself never scrolls sideways.
 */
export function Timeline({
  label,
  title,
  milestones,
  today,
}: {
  label: string;
  title: string;
  milestones: Milestone[];
  today: { label: string; text: string };
}) {
  const rows = [...milestones].sort((a, b) => sortKey(a.year) - sortKey(b.year));
  return (
    <section className="bg-mist py-14 md:py-20" aria-labelledby="about-timeline">
      <div className="wrap">
        <div className="section-rule reveal">
          <p className="eyebrow">{label}</p>
        </div>
        <h2 id="about-timeline" className="reveal mt-8 max-w-3xl font-display text-display-md text-balance">
          <Rich text={title} />
        </h2>
      </div>
      <div className="wrap mt-10 md:mt-14">
        <ol
          className="about-ledger -mx-[var(--gutter)] flex overflow-x-auto px-[var(--gutter)] pb-4"
          tabIndex={0}
          aria-label={label}
        >
          {rows.map((m, i) => (
            <li
              key={`${m.year}-${i}`}
              className="group relative w-[68vw] max-w-[19rem] shrink-0 border-t border-ink/50 pe-8 pt-6 sm:w-[40vw] lg:w-auto lg:max-w-none lg:min-w-[11rem] lg:flex-1"
            >
              <p className="num about-gold font-display text-[3.25rem] leading-none md:text-[4.25rem]">{m.year}</p>
              {m.href ? (
                <Link href={m.href} className="mt-4 block max-w-[24ch] leading-snug text-ink after:absolute after:inset-0 group-hover:underline">
                  {m.text}
                </Link>
              ) : (
                <p className="mt-4 max-w-[24ch] leading-snug text-ink">{m.text}</p>
              )}
              {m.place && <p className="mt-1 text-sm text-ink-mute">{m.place}</p>}
            </li>
          ))}
          <li className="relative w-[68vw] max-w-[19rem] shrink-0 border-t-2 border-forest pt-6 sm:w-[40vw] lg:w-auto lg:max-w-none lg:min-w-[14rem] lg:flex-[1.4]">
            <p className="font-display text-[3.25rem] leading-none text-forest italic md:text-[4.25rem]">{today.label}</p>
            <p className="mt-4 max-w-[30ch] leading-snug text-ink-soft">{today.text}</p>
          </li>
        </ol>
      </div>
    </section>
  );
}
