import { EthiopiaMap, mapX, mapY, type MapRegion } from "@/components/site/ethiopia-map";
import "./about.css";

// The farm-to-port route drawn over the shared Ethiopia outline. The outline
// keeps its own 395.2 × 306.8 box; this drawing widens it to the east so the
// onward sea legs and their labels fit. Same scale, same origin, so a lon/lat
// converts with the outline's mapX / mapY.

const MAP_W = 395.2;
const W = 620;
const H = 306.8;

const FARM = { x: mapX(38.83), y: mapY(6.57) }; // Bensa, Sidama
const ADDIS = { x: mapX(38.74), y: mapY(9.03) };
const DJIBOUTI = { x: mapX(43.15), y: mapY(11.6) };
const SEA_X = 474;
const MARKET_Y = [70, 120, 170, 220];

const pct = (x: number, y: number) => ({ left: `${(x / W) * 100}%`, top: `${(y / H) * 100}%` });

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
    <figure className="m-0">
      <figcaption className="sr-only">{caption}</figcaption>
      {/* Geography reads the same in every language, so the drawing stays left to right. */}
      <div dir="ltr" aria-hidden className="relative aspect-[620/306.8] w-full">
        <div className="absolute inset-y-0 start-0" style={{ width: `${(MAP_W / W) * 100}%` }}>
          <EthiopiaMap regions={regions} labels="none" dot={2.6} className="size-full" />
        </div>
        <svg viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 size-full overflow-visible">
          <defs>
            <marker id="about-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
              <path d="M1 1 9 5 1 9" fill="none" stroke="var(--color-forest)" strokeWidth={1.4} />
            </marker>
          </defs>
          {/* Overland: farm → Addis Ababa → Djibouti */}
          <path
            d={`M${FARM.x} ${FARM.y} Q${FARM.x + 14} ${(FARM.y + ADDIS.y) / 2} ${ADDIS.x} ${ADDIS.y} Q${ADDIS.x + 52} ${ADDIS.y - 54} ${DJIBOUTI.x} ${DJIBOUTI.y}`}
            pathLength={1}
            fill="none"
            stroke="var(--color-forest)"
            strokeWidth={2}
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
            className="route"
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
            />
          ))}
          {[FARM, ADDIS, DJIBOUTI].map((p, i) => (
            <g key={i}>
              <circle cx={p.x} cy={p.y} r={i === 0 ? 9 : 7} fill="none" stroke="var(--color-sun)" strokeWidth={1.4} vectorEffect="non-scaling-stroke" />
              <circle cx={p.x} cy={p.y} r={i === 0 ? 4.5 : 3.5} fill="var(--color-sun)" />
            </g>
          ))}
        </svg>

        {/* Labels in HTML so they stay readable at phone width. */}
        <Label at={pct(FARM.x + 14, FARM.y)} title={farm} note={farmNote} className="-translate-y-1/2" />
        <Label at={pct(ADDIS.x - 12, ADDIS.y)} title={addis} note={addisNote} className="-translate-x-full -translate-y-1/2 text-end" />
        <Label at={pct(DJIBOUTI.x - 6, DJIBOUTI.y + 14)} title={port} note={portNote} />
        <p
          className="eyebrow absolute hidden sm:block"
          style={pct(SEA_X, MARKET_Y[0] - 34)}
        >
          {onward}
        </p>
        {legs.map((m, i) => (
          <p
            key={m}
            className="absolute max-w-[24%] -translate-y-1/2 font-display text-[0.78rem] leading-tight text-ink sm:text-base md:text-lg"
            style={pct(SEA_X + 4, MARKET_Y[i])}
          >
            {m}
          </p>
        ))}
      </div>
    </figure>
  );
}

function Label({ at, title, note, className = "" }: { at: React.CSSProperties; title: string; note: string; className?: string }) {
  return (
    <div className={`absolute leading-tight ${className}`} style={at}>
      <p className="text-[0.72rem] font-semibold whitespace-nowrap text-ink sm:text-sm">{title}</p>
      <p className="mt-0.5 hidden text-xs whitespace-nowrap text-ink-mute sm:block">{note}</p>
    </div>
  );
}
