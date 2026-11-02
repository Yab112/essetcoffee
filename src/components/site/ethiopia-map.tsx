// Outline of Ethiopia with the growing regions marked. The outline was drawn once
// from Natural Earth (world-atlas countries-50m) in a plain lon/lat box, so a
// region's position is a straight line conversion: no projection library needed.

const LON0 = 32.9;
const LAT1 = 15.0;
const K = 26;
const W = 395.2;
const H = 306.8;
const OUTLINE = "M61.5,247.2L61.1,246.7L58.8,244.8L56.6,242.4L55.3,239.8L54.1,237.6L53.5,232.8L51.9,229.8L50.4,226.1L48.0,219.2L47.0,216.8L45.1,215.2L43.2,213.7L41.1,210.6L35.8,207.9L33.8,205.7L30.2,202.1L29.3,200.2L29.1,198.4L28.0,196.7L26.0,194.7L19.9,190.5L18.2,190.0L15.9,189.5L12.7,189.1L8.4,188.2L4.7,186.6L2.9,185.4L2.5,184.6L2.9,183.2L4.2,180.9L6.8,175.4L8.6,171.7L9.8,170.6L13.2,170.3L16.8,170.4L19.3,170.7L22.9,170.8L27.3,170.4L29.0,169.2L30.4,167.8L31.0,166.8L31.2,164.3L31.2,162.4L30.9,154.9L30.7,150.3L30.5,145.0L30.6,143.9L30.6,142.6L31.7,137.0L32.7,133.7L33.3,132.1L36.1,126.7L36.6,125.0L36.7,123.4L35.7,116.2L37.5,112.8L39.8,109.5L41.8,108.0L43.4,107.1L44.2,107.5L46.1,109.0L48.6,110.5L49.8,110.2L51.5,108.9L52.8,107.5L52.6,104.9L53.7,99.8L53.6,96.8L54.8,93.0L56.1,87.8L56.7,84.5L57.5,82.7L61.1,79.1L64.2,73.9L66.3,70.1L70.0,64.0L72.0,61.7L73.6,60.8L75.9,60.1L80.2,59.6L83.3,59.0L83.8,58.3L84.1,57.0L84.1,54.3L84.7,49.5L86.0,44.9L87.6,41.4L88.6,39.8L89.6,38.3L90.7,35.7L92.2,30.1L92.1,26.3L94.2,19.3L94.6,19.2L98.2,18.0L101.7,17.7L105.0,18.6L107.2,18.9L108.2,18.4L109.2,17.2L110.0,15.4L111.4,14.4L113.3,14.1L115.7,16.3L119.7,21.9L120.8,22.2L121.4,22.1L123.4,17.6L125.0,14.0L127.9,7.5L129.6,3.8L131.1,4.9L132.6,6.8L134.3,7.7L136.2,8.2L137.1,8.3L138.3,9.1L142.4,13.7L143.8,14.8L145.7,14.9L153.7,13.4L158.5,10.7L159.1,9.6L160.4,9.6L162.0,10.8L162.7,12.0L163.7,13.5L165.6,13.7L170.2,12.6L172.3,12.0L174.3,12.6L176.7,13.0L178.2,13.0L181.8,14.5L186.2,14.0L188.2,14.1L190.3,14.8L193.8,17.2L198.2,20.1L204.5,22.2L205.8,23.1L208.9,26.4L213.7,32.8L220.0,39.0L226.8,43.8L230.5,47.2L232.9,51.3L235.3,55.0L237.8,56.6L240.0,57.9L242.4,60.8L244.1,63.1L246.4,65.8L243.8,69.5L240.4,74.5L236.5,80.2L235.2,81.7L231.8,85.1L231.1,86.1L230.5,88.7L230.5,93.2L230.9,99.1L231.3,104.4L233.3,105.1L235.4,105.5L237.9,104.8L240.9,104.2L244.6,103.8L248.6,102.7L251.1,101.8L253.6,101.9L255.8,102.9L257,103.7L258.5,104.0L260.5,104.0L260.1,105.0L259.0,106.5L257.6,108.0L256.4,109.5L253.7,113.8L253.6,114.3L254.0,115.2L255.4,117.2L257,120.3L257.8,123.3L258.4,124.7L260.3,126.3L262.9,129.6L264.3,131.9L267.2,133.1L268.3,135.9L270.4,140.1L272.8,143.4L275.1,146.1L277.6,147.1L278.7,147.2L284.0,152.0L288.1,155.7L289.1,156.3L296.5,158.7L305.0,161.5L311.8,163.8L320.4,166.6L329.0,169.4L337.0,172.1L348.2,175.9L357.3,178.9L364.5,181.3L366.0,182.0L374.5,182.0L383.1,182.0L392.0,182.0L385.6,188.2L378.4,195.2L370.7,202.5L365.8,207.3L358.0,214.8L351.6,221.0L344.8,227.9L338.9,234.0L331.0,242.6L325.9,248.1L318.0,256.8L313.0,262.2L312.3,262.6L305.1,262.2L298.1,261.7L289.2,261.2L288.3,261.3L285.7,261.7L284.1,262.2L277.7,263.7L276.5,264.1L271.3,266.4L265.8,269.2L262.9,271.3L260.8,274.4L259.9,276.6L258.8,277.5L257.1,278.4L245.8,280.4L242.4,280.7L237.2,282.4L234.4,285.1L233.6,286.5L229.7,286.5L223.1,286.9L220.3,287.3L218.9,287.4L216.3,287.4L214.2,286.9L212.8,286.2L211.1,284.5L207.2,281.0L204.4,278.9L198.3,281.3L192.7,283.8L184.9,287.3L180.5,289.8L179.1,292.3L175.6,296.9L172.5,299.8L171.4,300.1L164.4,299.5L161.9,298.9L157.7,298.4L152.1,297.4L148.4,296.4L144.3,296.2L138.5,295.9L134.8,295.1L131.2,292.5L126.4,289.5L121.5,286.3L116.5,283.1L110.6,279.4L104.1,275.2L102.6,274.8L101.9,274.7L94.9,274.6L87.6,274.4L82.7,274.3L81.2,273.8L80.0,272.9L78.5,269.8L76.6,267.7L74.4,265.0L74.2,261.3L74.8,257.2L75.4,255.9L75.1,254.5L75.1,252.7L74.0,251.0L66.8,249.1L65.5,249.2L64.4,249.9L63.0,250.5L62.1,250.0L61.4,249.2L61.4,248.0Z";

export const mapX = (lng: number) => (lng - LON0) * K;
export const mapY = (lat: number) => (LAT1 - lat) * K;

export type MapRegion = { name: string; lat: number | null; lng: number | null };

/**
 * `active` highlights one region (region page, home track): a larger sun-gold
 * dot with a ring and its name, the others small and muted so they never
 * crowd it. Without `active` every dot carries a `data-dot` index so the home
 * page can light it up from CSS on hover.
 */
export function EthiopiaMap({
  regions,
  active,
  labels = "active",
  dot = 5,
  labelSize = 14,
  tone = "light",
  className,
}: {
  regions: MapRegion[];
  active?: number;
  /** "numbers" puts 1, 2, 3… in the dots, to match a numbered list next to the map. */
  labels?: "active" | "numbers" | "none";
  /** Dot radius in map units; small maps need larger dots to stay visible. */
  dot?: number;
  /** Label size in map units (raise it on small maps so the name stays legible). */
  labelSize?: number;
  /** "dark": translucent parchment line art for use over a photo. */
  tone?: "light" | "dark";
  className?: string;
}) {
  const dark = tone === "dark";
  const hasActive = active !== undefined;
  // Draw the active region last so it sits above its neighbours.
  const order = regions.map((_, i) => i).sort((a, b) => (a === active ? 1 : 0) - (b === active ? 1 : 0));
  return (
    <svg style={{ direction: "ltr" }} viewBox={`0 0 ${W} ${H}`} className={className} data-tone={tone} role="img" aria-label={regions.map((r) => r.name).join(", ")}>
      <path
        d={OUTLINE}
        fill={dark ? "rgb(245 240 231 / 0.1)" : "var(--color-mist)"}
        stroke={dark ? "rgb(245 240 231 / 0.8)" : "color-mix(in oklab, var(--color-ink) 22%, transparent)"}
        strokeWidth={dark ? 1.6 : 1}
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
      {order.map((i) => {
        const r = regions[i];
        if (r.lat == null || r.lng == null) return null;
        const x = mapX(r.lng);
        const y = mapY(r.lat);
        const on = active === i;
        const showLabel = labels === "active" && on;
        const numbered = labels === "numbers";
        const radius = numbered ? 9 : on ? dot * 1.3 : hasActive ? dot * 0.6 : dot;
        const place = showLabel ? labelPlace(i, regions, labelSize, dot) : null;
        return (
          <g key={i} data-dot={i + 1} className="map-dot" data-on={on || undefined} data-muted={(hasActive && !on) || undefined}>
            {on && dark && <circle cx={x} cy={y} r={dot * 3.2} fill="var(--color-sun)" opacity={0.25} />}
            {on && <circle cx={x} cy={y} r={dot * 2.4} fill="none" stroke="var(--color-sun)" strokeWidth={1.5} vectorEffect="non-scaling-stroke" />}
            <circle cx={x} cy={y} r={radius} className="map-dot-core" />
            {numbered && (
              <text x={x} y={y + 3.6} textAnchor="middle" fontSize={10} fontWeight={700} fill="var(--color-paper)" fontFamily="var(--font-sans)">
                {i + 1}
              </text>
            )}
            {place && (
              <text
                x={x + place.dx}
                y={y + place.dy}
                textAnchor={place.anchor}
                className="map-dot-label"
                fontSize={labelSize}
                paintOrder="stroke"
                stroke={dark ? "rgb(7 29 23 / 0.85)" : "var(--color-mist)"}
                strokeWidth={labelSize * 0.4}
                strokeLinejoin="round"
              >
                {r.name}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}

/** Put the active label where it covers the fewest other dots and stays inside the map. */
function labelPlace(i: number, regions: MapRegion[], size: number, dot: number) {
  const r = regions[i];
  const x = mapX(r.lng!);
  const y = mapY(r.lat!);
  const w = r.name.length * size * 0.56;
  const gap = dot * 3;
  const options = [
    { dx: gap, dy: size * 0.35, anchor: "start" as const, box: [x + gap, y - size / 2, x + gap + w, y + size / 2] },
    { dx: -gap, dy: size * 0.35, anchor: "end" as const, box: [x - gap - w, y - size / 2, x - gap, y + size / 2] },
    { dx: 0, dy: -gap - size * 0.2, anchor: "middle" as const, box: [x - w / 2, y - gap - size, x + w / 2, y - gap] },
    { dx: 0, dy: gap + size * 0.8, anchor: "middle" as const, box: [x - w / 2, y + gap, x + w / 2, y + gap + size] },
  ];
  const score = (b: number[]) =>
    regions.reduce((n, o, j) => {
      if (j === i || o.lat == null || o.lng == null) return n;
      const ox = mapX(o.lng);
      const oy = mapY(o.lat);
      return n + (ox > b[0] - dot && ox < b[2] + dot && oy > b[1] - dot && oy < b[3] + dot ? 1 : 0);
    }, 0) + (b[0] < 0 || b[2] > W || b[1] < 0 || b[3] > H ? 5 : 0);
  return options.reduce((best, o) => (score(o.box) < score(best.box) ? o : best));
}
