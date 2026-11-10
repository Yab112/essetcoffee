"use client";

import { Angry, Frown, Laugh, Meh, Smile } from "lucide-react";
import { cn } from "@eset/ui/utils";
import { SCALE, type Locale } from "@eset/core/questions";

const FACES = {
  1: { icon: Angry, tone: "data-[on=true]:bg-red-500 data-[on=true]:border-red-500" },
  2: { icon: Frown, tone: "data-[on=true]:bg-orange-500 data-[on=true]:border-orange-500" },
  3: { icon: Meh, tone: "data-[on=true]:bg-amber-500 data-[on=true]:border-amber-500" },
  4: { icon: Smile, tone: "data-[on=true]:bg-lime-600 data-[on=true]:border-lime-600" },
  5: { icon: Laugh, tone: "data-[on=true]:bg-emerald-600 data-[on=true]:border-emerald-600" },
} as const;

export function RatingInput({
  name,
  value,
  onChange,
  locale,
  labelledBy,
}: {
  name: string;
  value: number | undefined;
  onChange: (v: number) => void;
  locale: Locale;
  labelledBy: string;
}) {
  const selected = SCALE.find((s) => s.value === value);

  return (
    <div>
      <div role="radiogroup" aria-labelledby={labelledBy} className="grid grid-cols-5 gap-1.5 sm:gap-2">
        {([1, 2, 3, 4, 5] as const).map((v) => {
          const { icon: Icon, tone } = FACES[v];
          const on = value === v;
          const label = SCALE.find((s) => s.value === v)![locale];
          return (
            <button
              key={v}
              type="button"
              role="radio"
              aria-checked={on}
              aria-label={`${v} – ${label}`}
              name={name}
              data-on={on}
              onClick={() => onChange(v)}
              className={cn(
                "group flex h-14 flex-col items-center justify-center gap-0.5 rounded-xl border bg-background text-muted-foreground transition-all sm:h-16",
                "hover:-translate-y-0.5 hover:border-primary/40 hover:text-foreground hover:shadow-sm",
                "focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
                "data-[on=true]:scale-[1.04] data-[on=true]:text-white data-[on=true]:shadow-md",
                value !== undefined && !on && "opacity-60",
                tone,
              )}
            >
              <Icon className="size-5 sm:size-6" strokeWidth={on ? 2.25 : 1.75} />
              <span className="text-[11px] font-semibold tabular-nums">{v}</span>
            </button>
          );
        })}
      </div>
      <p
        className={cn(
          "mt-2 h-4 text-xs font-medium transition-opacity",
          selected ? "text-foreground opacity-100" : "opacity-0",
        )}
        aria-live="polite"
      >
        {selected?.[locale]}
      </p>
    </div>
  );
}
