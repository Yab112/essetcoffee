// Dotted world map with routes from Ethiopia to the markets we ship to.
// The land dots are a static SVG used as a CSS mask (cached, ~6 KB gzipped);
// routes and labels are drawn on top in the same 1000 × 470 coordinate space.
// Coordinates come from d3-geo's geoNaturalEarth1, rotated -15° and fitted to
// that box (generated once offline with world-atlas land-110m).

const W = 1000;
const H = 470;
const ORIGIN = { x: 565.7, y: 233.5 }; // Addis Ababa

const DESTINATIONS = [
  { x: 608.5, y: 181.3, lift: 0.55, align: "end" }, // Dubai — Middle East
  { x: 782, y: 161.8, lift: 0.28, align: "end" }, // Shanghai — China
  { x: 463.5, y: 97.2, lift: 0.3, align: "end" }, // London — United Kingdom
  { x: 272.7, y: 131.3, lift: 0.28, align: "start" }, // New York — United States
] as const;

function arc(to: { x: number; y: number; lift: number }) {
  const mx = (ORIGIN.x + to.x) / 2;
  const my = (ORIGIN.y + to.y) / 2;
  const dist = Math.hypot(to.x - ORIGIN.x, to.y - ORIGIN.y);
  return `M${ORIGIN.x} ${ORIGIN.y} Q${mx.toFixed(1)} ${(my - dist * to.lift).toFixed(1)} ${to.x} ${to.y}`;
}

const pct = (x: number, y: number) => ({
  left: `${(x / W) * 100}%`,
  top: `${(y / H) * 100}%`,
});

export function WorldRoutes({
  labels,
  origin,
}: {
  labels: string[];
  origin: string;
}) {
  return (
    // On phones the map is cropped to the band between New York and Shanghai,
    // so routes and labels stay legible instead of shrinking to a thumbnail.
    <div dir="ltr" className="overflow-hidden">
      <div className="relative -ml-[42%] aspect-[1000/470] w-[175%] sm:ml-0 sm:w-full">
        <div
          className="world-dots absolute inset-0 text-forest-300/30"
          aria-hidden
        />
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="absolute inset-0 size-full overflow-visible"
          aria-hidden
        >
          {DESTINATIONS.map((d, i) => (
            <path
              key={i}
              d={arc(d)}
              pathLength={1}
              fill="none"
              stroke="var(--color-sun)"
              strokeWidth={1.4}
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
              className="route"
            />
          ))}
          {DESTINATIONS.map((d, i) => (
            <circle
              key={i}
              cx={d.x}
              cy={d.y}
              r={3.5}
              fill="var(--color-paper)"
            />
          ))}
          <circle
            cx={ORIGIN.x}
            cy={ORIGIN.y}
            r={5}
            fill="var(--color-sun)"
            className="pulse-ring"
          />
          <circle cx={ORIGIN.x} cy={ORIGIN.y} r={5} fill="var(--color-sun)" />
        </svg>

        {/* Labels in HTML so they stay readable at every width. */}
        <span
          className="absolute translate-x-3 translate-y-1 text-[0.7rem] font-semibold tracking-[0.14em] whitespace-nowrap text-sun uppercase sm:text-xs"
          style={pct(ORIGIN.x, ORIGIN.y)}
        >
          {origin}
        </span>
        {DESTINATIONS.map((d, i) => (
          <span
            key={i}
            className={`absolute -translate-y-[160%] text-[0.7rem] whitespace-nowrap text-paper/85 sm:text-xs ${d.align === "end" ? "-translate-x-full" : ""}`}
            style={pct(d.x, d.y)}
          >
            {labels[i]}
          </span>
        ))}
      </div>
    </div>
  );
}
