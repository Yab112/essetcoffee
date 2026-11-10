import { cn } from "@eset/ui/utils";

// Insights charts, drawn on the server as plain HTML and SVG: no chart
// library in the browser, and nothing to wait for after the page arrives.

const day = (v: string) => new Date(`${v}T00:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short" });

/** Responses per day: one bar per day, with the busiest day as the scale. Hover a bar for its count. */
export function TrendChart({ data }: { data: { day: string; count: number }[] }) {
  const max = Math.max(1, ...data.map((d) => d.count));
  const total = data.reduce((a, d) => a + d.count, 0);
  if (data.length === 0) return <p className="py-10 text-center text-xs text-muted-foreground">No responses in this period.</p>;
  const w = 100 / data.length;
  return (
    <figure className="w-full">
      <div className="flex h-48 gap-2">
        <div className="flex flex-col justify-between text-end text-[10px] text-muted-foreground tabular-nums" aria-hidden>
          <span>{max}</span>
          <span>{Math.round(max / 2)}</span>
          <span>0</span>
        </div>
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="h-full flex-1 border-b border-s"
          role="img"
          aria-label={`${total} responses over ${data.length} days, at most ${max} on one day`}
        >
          {[25, 50, 75].map((y) => (
            <line key={y} x1="0" x2="100" y1={y} y2={y} stroke="var(--border)" strokeWidth="0.3" vectorEffect="non-scaling-stroke" />
          ))}
          {data.map((d, i) => {
            const h = (d.count / max) * 100;
            return (
              <rect key={d.day} x={i * w + w * 0.15} width={w * 0.7} y={100 - h} height={h} fill="var(--chart-1)">
                <title>{`${day(d.day)}: ${d.count} ${d.count === 1 ? "response" : "responses"}`}</title>
              </rect>
            );
          })}
        </svg>
      </div>
      <figcaption className="mt-1.5 flex justify-between ps-6 text-[10px] text-muted-foreground">
        <span>{day(data[0].day)}</span>
        <span>{day(data[data.length - 1].day)}</span>
      </figcaption>
    </figure>
  );
}

/** Average score per question, 0 to 5, as labelled bars. Weak scores (below 3.5) are marked. */
export function QuestionChart({ data }: { data: { short: string; label: string; avg: number }[] }) {
  return (
    <ul className="space-y-2">
      {data.map((q) => (
        <li key={q.short} className="grid grid-cols-[6rem_minmax(0,1fr)_2.5rem] items-center gap-3 text-xs" title={q.label}>
          <span className="truncate text-muted-foreground">{q.short}</span>
          <span className="block h-2.5 bg-muted">
            <span
              className={cn("block h-full", q.avg < 3.5 ? "bg-[var(--negative)]" : q.avg < 4 ? "bg-[var(--neutral)]" : "bg-[var(--chart-1)]")}
              style={{ width: `${(q.avg / 5) * 100}%` }}
            />
          </span>
          <span className="text-end font-semibold tabular-nums">{q.avg.toFixed(1)}</span>
        </li>
      ))}
    </ul>
  );
}
