import { Arrow } from "@/components/site/icons";
import Link from "next/link";
import { Rich } from "@/components/site/parts";

/** Two columns on dark forest: where we ship, and how an order works (the export page's own steps and terms). */
export function HowToBuy({
  label,
  title,
  ship,
  order,
  links,
}: {
  label: string;
  title: string;
  ship: { title: string; body: string; markets: string[]; route: string[] };
  order: { title: string; steps: string[]; terms: { label: string; value: string }[] };
  links: { exportHref: string; exportLabel: string; samplesHref: string; samplesLabel: string };
}) {
  return (
    <section className="bg-forest-950 text-paper" aria-labelledby="about-buy">
      <div className="wrap py-14 md:py-20">
        <div className="section-rule reveal" data-tone="dark">
          <p className="eyebrow text-forest-300!">{label}</p>
        </div>
        <h2 id="about-buy" className="reveal mt-8 max-w-3xl font-display text-display-md text-balance">
          <Rich text={title} />
        </h2>

        <div className="mt-12 grid gap-14 md:mt-16 md:grid-cols-12 md:gap-8">
          <div className="reveal md:col-span-5">
            <h3 className="font-display text-display-sm">{ship.title}</h3>
            <p className="mt-4 max-w-md leading-relaxed text-forest-100/80">{ship.body}</p>
            <ul className="mt-8 border-t border-white/15">
              {ship.markets.map((m) => (
                <li key={m} className="border-b border-white/15 py-4 font-display text-[1.7rem] leading-tight">
                  {m}
                </li>
              ))}
            </ul>
            <p className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-forest-100/80">
              {ship.route.map((r, i) => (
                <span key={r} className="inline-flex items-center gap-3">
                  {i > 0 && <Arrow className="size-3.5 text-forest-300" />}
                  {r}
                </span>
              ))}
            </p>
          </div>

          <div className="reveal md:col-span-6 md:col-start-7">
            <h3 className="font-display text-display-sm">{order.title}</h3>
            <ol className="mt-8 border-t border-white/15">
              {order.steps.map((s, i) => (
                <li key={s} className="grid grid-cols-[2.25rem_1fr] border-b border-white/15 py-3.5">
                  <span className="num font-display text-forest-300 italic">{i + 1}</span>
                  <span>{s}</span>
                </li>
              ))}
            </ol>
            <dl className="mt-8 grid gap-x-8 gap-y-5 sm:grid-cols-2">
              {order.terms.map((t) => (
                <div key={t.label}>
                  <dt className="eyebrow text-forest-300!">{t.label}</dt>
                  <dd className="mt-1.5 text-sm leading-relaxed text-forest-100/85">{t.value}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-10 flex flex-wrap gap-3">
              <Link href={links.samplesHref} className="btn btn-light">
                {links.samplesLabel} <Arrow />
              </Link>
              <Link href={links.exportHref} className="btn btn-outline text-paper">
                {links.exportLabel} <Arrow />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
