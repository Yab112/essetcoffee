// Dotted world map with routes from Ethiopia to the markets we ship to.
// Everything is ONE SVG in one coordinate space (1000 × 470, d3-geo
// geoNaturalEarth1 rotated -15°, fitted once offline with world-atlas
// land-110m): the land is a small 1-bit silhouette (/world-land.png, ~5 KB)
// used as a mask over an even dot pattern, and the arcs, dots and labels sit
// on the same coordinates, so every arc ends exactly on its market at any width.
// Arcs draw once when the map scrolls into view (reveal observer); with
// reduced motion, or already on screen, they are simply drawn.
// Once drawn, small containers float along each arc to their market and land
// with a soft ripple (world-motion.tsx, one small client island).

import { WorldMotion } from "./world-motion";

const VIEW = { x: 140, y: 12, w: 820, h: 430 }; // the Americas to Australia, nothing cut through
const ORIGIN = { x: 565.7, y: 233.5 }; // Addis Ababa

const DESTINATIONS = [
  { x: 608.5, y: 181.3, lift: 0.55, align: "start" }, // Dubai — Middle East
  { x: 782, y: 161.8, lift: 0.28, align: "start" }, // Shanghai — China
  { x: 463.5, y: 97.2, lift: 0.3, align: "end" }, // London — United Kingdom
  { x: 272.7, y: 131.3, lift: 0.28, align: "end" }, // New York — United States
] as const;

function arc(to: { x: number; y: number; lift: number }) {
  const mx = (ORIGIN.x + to.x) / 2;
  const my = (ORIGIN.y + to.y) / 2;
  const dist = Math.hypot(to.x - ORIGIN.x, to.y - ORIGIN.y);
  return `M${ORIGIN.x} ${ORIGIN.y} Q${mx.toFixed(1)} ${(my - dist * to.lift).toFixed(1)} ${to.x} ${to.y}`;
}

const pct = (x: number, y: number) => ({
  left: `${((x - VIEW.x) / VIEW.w) * 100}%`,
  top: `${((y - VIEW.y) / VIEW.h) * 100}%`,
});

export function WorldRoutes({ labels, origin }: { labels: string[]; origin: string }) {
  return (
    // Phones: the map is shown ~1.4× larger, cropped to the band from New York
    // to Shanghai, with labels above their markers, so it never turns microscopic.
    <div dir="ltr" className="overflow-hidden">
    <div className="world-map relative -ms-[9.8%] w-[134%] sm:ms-0 sm:w-full" style={{ aspectRatio: `${VIEW.w} / ${VIEW.h}` }}>
      <svg viewBox={`${VIEW.x} ${VIEW.y} ${VIEW.w} ${VIEW.h}`} className="absolute inset-0 size-full" aria-hidden>
        <defs>
          <pattern id="wr-dot" width="5" height="5" patternUnits="userSpaceOnUse">
            <circle cx="2.5" cy="2.5" r="1.2" fill="var(--color-forest-300)" />
          </pattern>
          {/* Drawn in screen pixels; --wk scales them back from map units. */}
          <g id="wr-box">
            <circle r={11} fill="var(--color-sun)" opacity={0.16} />
            <rect x={-8} y={-4} width={16} height={8} rx={1} fill="var(--color-sun)" />
            <path d="M-5 -2.4V2.4M-2.3 -2.4V2.4M0.4 -2.4V2.4M3.1 -2.4V2.4" stroke="var(--color-forest-950)" strokeWidth={0.7} opacity={0.55} />
            <rect x={4.6} y={-4} width={3.4} height={8} rx={0.8} fill="var(--color-paper)" opacity={0.9} />
          </g>
          <mask id="wr-land" maskUnits="userSpaceOnUse" x="0" y="0" width="1000" height="470">
            <image href="/world-land.png" width="1000" height="470" />
          </mask>
        </defs>
        <rect width="1000" height="470" fill="url(#wr-dot)" mask="url(#wr-land)" opacity="0.42" />
        {DESTINATIONS.map((d, i) => (
          <path
            key={i}
            d={arc(d)}
            pathLength={1}
            fill="none"
            stroke="var(--color-sun)"
            strokeLinecap="round"
            className="route"
            style={{ transitionDelay: `${200 + i * 180}ms` }}
            data-wr-arc
          />
        ))}
        {DESTINATIONS.map((d, i) => (
          <g key={i}>
            <circle cx={d.x} cy={d.y} r={7} fill="none" stroke="var(--color-sun)" strokeWidth={1.2} className="wr-ripple" data-wr-ripple />
            <circle cx={d.x} cy={d.y} r={7} fill="var(--color-paper)" opacity={0.15} />
            <circle cx={d.x} cy={d.y} r={3.6} fill="var(--color-paper)" />
          </g>
        ))}
        <circle cx={ORIGIN.x} cy={ORIGIN.y} r={11} fill="none" stroke="var(--color-sun)" strokeWidth={1} opacity={0.6} vectorEffect="non-scaling-stroke" />
        <circle cx={ORIGIN.x} cy={ORIGIN.y} r={5} fill="var(--color-sun)" />
        {DESTINATIONS.map((_, i) => (
          <use key={i} href="#wr-box" opacity={0} data-wr-box />
        ))}
      </svg>
      <WorldMotion />

      {/* Labels in HTML (same coordinates, as percentages) so they stay readable at every width. */}
      <span
        className="absolute translate-x-3 translate-y-1.5 text-[0.62rem] font-semibold tracking-[0.14em] whitespace-nowrap text-sun uppercase sm:translate-x-5 sm:text-xs"
        style={pct(ORIGIN.x, ORIGIN.y)}
      >
        {origin}
      </span>
      {DESTINATIONS.map((d, i) => (
        <span
          key={i}
          className={`absolute -translate-x-1/2 -translate-y-[175%] text-[0.72rem] whitespace-nowrap text-paper sm:-translate-y-1/2 sm:text-sm ${
            d.align === "end" ? "sm:-translate-x-full sm:pe-4" : "sm:translate-x-0 sm:ps-4"
          }`}
          style={pct(d.x, d.y)}
        >
          {labels[i]}
        </span>
      ))}
    </div>
    </div>
  );
}
