import { EthiopiaMap, mapX, mapY, type MapRegion } from "@/components/site/ethiopia-map";
import "./about.css";

// The farm-to-port route drawn over the shared Ethiopia outline. The outline
// keeps its own 395.2 × 306.8 box; this drawing widens it to the east so the
// onward sea legs and their labels fit. Same scale, same origin, so a lon/lat
// converts with the outline's mapX / mapY.
//
// The sack, its trail and the four containers are drawn here at rest: the
// containers sit at their markets, which is also what reduced motion and
// no-JS visitors see. route-motion.tsx (a small client island) moves them.

const MAP_W = 395.2;
const W = 620;
const H = 306.8;

const FARM = { x: mapX(38.83), y: mapY(6.57) }; // Bensa, Sidama
const ADDIS = { x: mapX(38.74), y: mapY(9.03) };
const DJIBOUTI = { x: mapX(43.15), y: mapY(11.6) };
const SEA_X = 474;
const MARKET_Y = [70, 120, 170, 220];
/** Where a container rests on its sea leg: just short of the arrowhead. */
const REST_X = SEA_X - 24;
const TRAIL = 8;

const pct = (x: number, y: number) => ({ left: `${(x / W) * 100}%`, top: `${(y / H) * 100}%` });
const at = (x: number, y: number) => ({ transform: `translate(${x}px, ${y}px) scale(var(--pk, 0.8))` });

export function RouteMap({
  regions,
  farm,
  farmNote,
  addis,
  addisNote,
  port,
  portNote,
  onward,
  markets,
  caption,
}: {
  regions: MapRegion[];
  farm: string;
  farmNote: string;
  addis: string;
  addisNote: string;
  port: string;
  portNote: string;
  onward: string;
  markets: string[];
  caption: string;
}) {
  const legs = markets.slice(0, MARKET_Y.length);
  return (
    <figure className="m-0" data-rm-figure>
      <figcaption className="sr-only">{caption}</figcaption>
      {/* Geography reads the same in every language, so the drawing stays left to right. */}
      <div dir="ltr" aria-hidden className="relative aspect-[620/306.8] w-full">
        <div className="absolute inset-y-0 start-0" style={{ width: `${(MAP_W / W) * 100}%` }}>
          <EthiopiaMap regions={regions} labels="none" dot={2.6} className="size-full" />
        </div>
        <svg viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 size-full overflow-visible" data-rm data-addis={`${ADDIS.x} ${ADDIS.y}`}>
          <defs>
            <marker id="about-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
              <path d="M1 1 9 5 1 9" fill="none" stroke="var(--color-forest)" strokeWidth={1.4} />
            </marker>
            {/* Icons are drawn in screen pixels; --pk scales them back from map units. */}
            <g id="rm-sack">
              <circle r={10} fill="var(--color-sun)" opacity={0.22} />
              <ellipse cy={10.4} rx={6.5} ry={1.4} fill="var(--color-forest)" opacity={0.18} />
              <path
                d="M-5 -9.6 -3.1 -6.4Q0 -5.7 3.1 -6.4L5 -9.6 5.7 -6C8.3 -3 8.7 3.6 7.3 8.4Q0 10.4 -7.3 8.4C-8.7 3.6 -8.3 -3 -5.7 -6Z"
                fill="color-mix(in oklab, var(--color-sun) 42%, var(--color-paper))"
                stroke="var(--color-forest)"
                strokeWidth={1.1}
                strokeLinejoin="round"
              />
              <path d="M-5.9 -5.8Q0 -4.6 5.9 -5.8" fill="none" stroke="var(--color-forest)" strokeWidth={1.3} strokeLinecap="round" />
              <path d="M-7.6 0.6Q0 1.6 7.6 0.6M-7.5 3Q0 4 7.5 3" fill="none" stroke="var(--color-forest)" strokeWidth={0.8} opacity={0.75} />
            </g>
            <g id="rm-box">
              <ellipse cy={7.6} rx={11} ry={1.5} fill="var(--color-forest)" opacity={0.16} />
              <rect x={-11} y={-5.5} width={22} height={11} rx={1.2} fill="var(--color-forest)" />
              <path d="M-7.4 -3.4V3.4M-4 -3.4V3.4M-0.6 -3.4V3.4M2.8 -3.4V3.4" stroke="var(--color-paper)" strokeWidth={0.8} opacity={0.4} />
              <rect x={6.2} y={-5.5} width={4.8} height={11} rx={1} fill="var(--color-sun)" />
              <path d="M8.6 -3.4V3.4" stroke="var(--color-forest)" strokeWidth={0.7} opacity={0.55} />
            </g>
          </defs>
          {/* Overland: farm → Addis Ababa → Djibouti */}
          <path
            d={`M${FARM.x} ${FARM.y} Q${FARM.x + 14} ${(FARM.y + ADDIS.y) / 2} ${ADDIS.x} ${ADDIS.y} Q${ADDIS.x + 52} ${ADDIS.y - 54} ${DJIBOUTI.x} ${DJIBOUTI.y}`}
            pathLength={1}
            fill="none"
            stroke="var(--color-forest)"
            strokeWidth={2}
            strokeLinecap="round"
            className="route"
            data-land
          />
          {/* By sea, onward to each market */}
          {legs.map((_, i) => (
            <path
              key={i}
              d={`M${DJIBOUTI.x + 4} ${DJIBOUTI.y} C${DJIBOUTI.x + 70} ${DJIBOUTI.y} ${SEA_X - 90} ${MARKET_Y[i]} ${SEA_X - 6} ${MARKET_Y[i]}`}
              fill="none"
              stroke="var(--color-forest)"
              strokeWidth={1.2}
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
              className="about-sea"
              markerEnd="url(#about-arrow)"
              data-sea
            />
          ))}
          {[FARM, ADDIS, DJIBOUTI].map((p, i) => (
            <g key={i}>
              <circle cx={p.x} cy={p.y} r={i === 0 ? 9 : 7} fill="none" stroke="var(--color-sun)" strokeWidth={1.4} vectorEffect="non-scaling-stroke" />
              <circle cx={p.x} cy={p.y} r={i === 0 ? 4.5 : 3.5} fill="var(--color-sun)" />
              <circle cx={p.x} cy={p.y} r={i === 0 ? 9 : 7} fill="none" stroke="var(--color-sun)" strokeWidth={1.4} vectorEffect="non-scaling-stroke" className="rm-pulse" data-stop={i} />
            </g>
          ))}
          {/* Glowing trail behind the sack, then the sack itself (hidden at rest). */}
          <g data-trail>
            {Array.from({ length: TRAIL }, (_, j) => (
              <circle key={j} r={3 - j * 0.26} fill="var(--color-sun)" opacity={0} />
            ))}
          </g>
          <use href="#rm-sack" data-sack opacity={0} style={at(DJIBOUTI.x, DJIBOUTI.y)} />
          {legs.map((_, i) => (
            <use key={i} href="#rm-box" data-box style={at(REST_X, MARKET_Y[i])} />
          ))}
        </svg>

        {/* Labels in HTML so they stay readable at phone width. */}
        <Label at={pct(FARM.x + 14, FARM.y)} title={farm} note={farmNote} className="-translate-y-1/2" />
        <Label at={pct(ADDIS.x - 12, ADDIS.y)} title={addis} note={addisNote} className="-translate-x-full -translate-y-1/2 text-end" />
        {/* Above and to the left of the port: the sea legs fan out to the right and below it. */}
        <Label at={pct(DJIBOUTI.x - 10, DJIBOUTI.y - 8)} title={port} note={portNote} className="-translate-x-full -translate-y-full text-end" />
        <p className="eyebrow absolute hidden sm:block" style={pct(SEA_X, MARKET_Y[0] - 34)}>
          {onward}
        </p>
        {legs.map((m, i) => (
          <p
            key={m}
            className="rm-market absolute -translate-y-1/2 font-display text-[0.7rem] whitespace-nowrap leading-tight text-ink sm:text-base md:text-lg"
            style={pct(SEA_X + 4, MARKET_Y[i])}
            data-market
          >
            <span className="rm-market-name">{m}</span>
            <svg viewBox="0 0 12 12" className="rm-tick" aria-hidden>
              <circle cx={6} cy={6} r={5.4} fill="var(--color-sun)" />
              <path d="M3.4 6.2 5.2 8 8.7 4.4" fill="none" stroke="var(--color-paper)" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </p>
        ))}
      </div>
    </figure>
  );
}

function Label({ at, title, note, className = "" }: { at: React.CSSProperties; title: string; note: string; className?: string }) {
  return (
    <div className={`rm-label absolute leading-tight ${className}`} style={at}>
      <p className="text-[0.72rem] font-semibold whitespace-nowrap text-ink sm:text-sm">{title}</p>
      <p className="mt-0.5 hidden text-xs whitespace-nowrap text-ink-mute sm:block">{note}</p>
    </div>
  );
}
