// A coffee branch drawn in line: stem, paired leaves and cherry clusters at the
// nodes, the way Arabica fruits along its branches. Inline SVG (~3 KB), coloured
// with currentColor; the cherries take the cherry red. It sways very slightly.

const LEAF = "M0 0C28-22 98-26 150 0C98 26 28 22 0 0Z";

type Node = { x: number; y: number; s: number; cherries?: number };

const NODES: Node[] = [
  { x: 150, y: 575, s: 1.05 },
  { x: 205, y: 488, s: 1, cherries: 5 },
  { x: 262, y: 410, s: 0.95 },
  { x: 312, y: 338, s: 0.92, cherries: 6 },
  { x: 362, y: 268, s: 0.85 },
  { x: 420, y: 196, s: 0.78, cherries: 4 },
  { x: 478, y: 128, s: 0.68 },
  { x: 532, y: 70, s: 0.55 },
];

// Cherry offsets around a node, in a loose cluster.
const CLUSTER = [
  [0, 0],
  [16, 6],
  [-12, 12],
  [6, 22],
  [22, 22],
  [-6, -12],
];

export function CoffeeBranch({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 600 700" className={className} aria-hidden fill="none">
      <g className="branch-sway" stroke="currentColor" strokeWidth={1.3} strokeLinecap="round" strokeLinejoin="round">
        <path d="M70 690C150 540 250 430 330 310S470 110 575 30" vectorEffect="non-scaling-stroke" />
        {NODES.map((n, i) => (
          <g key={i} transform={`translate(${n.x} ${n.y})`}>
            {/* Leaves: one each side of the stem, slightly alternating. */}
            {[i % 2 ? -128 : -138, i % 2 ? 38 : 28].map((a, j) => (
              <g key={j} transform={`rotate(${a}) scale(${n.s})`}>
                <path d={LEAF} vectorEffect="non-scaling-stroke" />
                <path d="M6 0H140" strokeOpacity={0.6} vectorEffect="non-scaling-stroke" />
                {[38, 68, 98].map((x) => (
                  <path key={x} d={`M${x} 0l14 -11M${x} 0l14 11`} strokeOpacity={0.45} vectorEffect="non-scaling-stroke" />
                ))}
              </g>
            ))}
            {n.cherries &&
              CLUSTER.slice(0, n.cherries).map(([cx, cy], k) => (
                <circle
                  key={k}
                  cx={cx + 4}
                  cy={cy + 6}
                  r={k % 3 === 0 ? 9 : 8}
                  fill={k % 2 ? "var(--color-cherry)" : "var(--color-sun)"}
                  fillOpacity={0.55}
                  vectorEffect="non-scaling-stroke"
                />
              ))}
          </g>
        ))}
      </g>
    </svg>
  );
}
