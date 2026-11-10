import "./about.css";

export type Figure = { value: number; caption: string };

/**
 * One line of figures, each counted from data (settings, regions, offices).
 * Unlike the home facts band (label over number on a leaf photo), the number
 * here leads and its caption runs beside it, on a flat forest ground.
 */
export function Figures({ label, figures }: { label: string; figures: Figure[] }) {
  const shown = figures.filter((f) => f.value > 0);
  if (!shown.length) return null;
  return (
    <section className="bg-forest text-paper" aria-label={label}>
      <div className="wrap py-12 md:py-16">
        <p className="eyebrow reveal text-forest-300!">{label}</p>
        <dl className="mt-8 grid border-t border-white/15 sm:grid-cols-2 lg:flex lg:flex-nowrap">
          {shown.map((f) => (
            <div
              key={f.caption}
              className="reveal grid grid-cols-[6.75rem_1fr] items-baseline gap-4 border-b border-white/15 py-5 lg:flex lg:flex-1 lg:border-b-0 lg:py-8 lg:not-first:border-s lg:not-first:ps-6 xl:not-first:ps-8"
            >
              <dt className="max-w-[17ch] text-sm leading-snug text-forest-100/85">{f.caption}</dt>
              <dd className="num about-gold-on-dark order-first font-display text-[3.5rem] leading-none md:text-[4.5rem]">{f.value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
