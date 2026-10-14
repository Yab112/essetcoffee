"use client";

import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, LabelList, XAxis, YAxis } from "recharts";
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";

const trendConfig = {
  count: { label: "Responses", color: "var(--chart-1)" },
} satisfies ChartConfig;

export function TrendChart({ data }: { data: { day: string; count: number }[] }) {
  return (
    <ChartContainer config={trendConfig} className="aspect-auto h-56 w-full">
      <AreaChart data={data} margin={{ left: -24, right: 8, top: 8 }}>
        <defs>
          <linearGradient id="fillCount" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="var(--color-count)" stopOpacity={0.35} />
            <stop offset="95%" stopColor="var(--color-count)" stopOpacity={0.02} />
          </linearGradient>
        </defs>
        <CartesianGrid vertical={false} strokeDasharray="3 3" />
        <XAxis
          dataKey="day"
          tickLine={false}
          axisLine={false}
          tickMargin={8}
          minTickGap={28}
          tickFormatter={(v: string) =>
            new Date(`${v}T00:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short" })
          }
        />
        <YAxis allowDecimals={false} tickLine={false} axisLine={false} width={48} />
        <ChartTooltip
          cursor={false}
          content={
            <ChartTooltipContent
              labelFormatter={(v) =>
                new Date(`${v}T00:00:00`).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" })
              }
              indicator="dot"
            />
          }
        />
        <Area dataKey="count" type="monotone" fill="url(#fillCount)" stroke="var(--color-count)" strokeWidth={2} />
      </AreaChart>
    </ChartContainer>
  );
}

const questionConfig = {
  avg: { label: "Average", color: "var(--chart-1)" },
} satisfies ChartConfig;

function barColor(v: number) {
  if (v >= 4) return "var(--positive)";
  if (v >= 3) return "var(--neutral)";
  return "var(--negative)";
}

export function QuestionChart({ data }: { data: { short: string; label: string; avg: number }[] }) {
  return (
    <ChartContainer config={questionConfig} className="aspect-auto h-80 w-full">
      <BarChart data={data} layout="vertical" margin={{ left: 0, right: 36 }}>
        <CartesianGrid horizontal={false} strokeDasharray="3 3" />
        <XAxis type="number" domain={[0, 5]} ticks={[0, 1, 2, 3, 4, 5]} tickLine={false} axisLine={false} />
        <YAxis dataKey="short" type="category" tickLine={false} axisLine={false} width={84} tickMargin={4} />
        <ChartTooltip
          cursor={{ fill: "var(--muted)", opacity: 0.5 }}
          content={
            <ChartTooltipContent
              hideIndicator
              labelFormatter={(_, p) => p?.[0]?.payload?.label}
              formatter={(v) => <span className="font-mono font-medium">{Number(v).toFixed(2)} / 5</span>}
            />
          }
        />
        <Bar dataKey="avg" radius={6} barSize={18}>
          {data.map((d) => (
            <Cell key={d.short} fill={barColor(d.avg)} />
          ))}
          <LabelList
            dataKey="avg"
            position="right"
            className="fill-foreground"
            fontSize={12}
            formatter={(v) => Number(v).toFixed(1)}
          />
        </Bar>
      </BarChart>
    </ChartContainer>
  );
}
