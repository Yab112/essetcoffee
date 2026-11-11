"use client";

import { useId, useState, useTransition } from "react";
import { ArrowDown, ArrowUp, Plus, X } from "lucide-react";
import { Button } from "@eset/ui/button";
import { Input } from "@eset/ui/input";
import { Switch } from "@eset/ui/switch";
import { cn } from "@eset/ui/utils";
import type { MenuHours } from "@eset/core/types/menu";

// Form pieces for the café menu editors. Each one posts plain named fields,
// so a whole editor still submits as one FormData.

/**
 * For `<form onSubmit>`: sends the form to a `useActionState` action without
 * React clearing the fields afterwards, so a refused save keeps what was typed.
 */
export function useKeepSubmit(action: (f: FormData) => void) {
  const [, start] = useTransition();
  return (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    start(() => action(f));
  };
}

/** Monday first, as on a café wall. Values are JS weekdays (0 = Sunday). */
const WEEK = [
  { d: 1, en: "Mon", am: "ሰኞ" },
  { d: 2, en: "Tue", am: "ማክሰ" },
  { d: 3, en: "Wed", am: "ረቡዕ" },
  { d: 4, en: "Thu", am: "ሐሙስ" },
  { d: 5, en: "Fri", am: "ዓርብ" },
  { d: 6, en: "Sat", am: "ቅዳሜ" },
  { d: 0, en: "Sun", am: "እሑድ" },
];

/** Serving hours: posts hoursOn, hoursDays (one per day), hoursFrom, hoursTo. */
export function HoursField({ value, label, hint }: { value: MenuHours | null | undefined; label: string; hint: string }) {
  const id = useId();
  const [on, setOn] = useState(!!value);
  const [days, setDays] = useState<number[]>(value?.days?.length ? value.days : [0, 1, 2, 3, 4, 5, 6]);
  return (
    <div className="space-y-3">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-[13px] font-medium">{label}</p>
          <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p>
        </div>
        <Switch checked={on} onCheckedChange={setOn} aria-label={label} />
        <input type="hidden" name="hoursOn" value={on ? "true" : "false"} />
      </div>
      {on && (
        <div className="space-y-3 border-s-2 ps-3">
          <fieldset>
            <legend className="sr-only">Days</legend>
            <div className="flex flex-wrap gap-1.5">
              {WEEK.map((w) => {
                const checked = days.includes(w.d);
                return (
                  <label
                    key={w.d}
                    className={cn(
                      "flex cursor-pointer flex-col items-center border px-2 py-1 text-xs select-none has-[:focus-visible]:ring-[3px] has-[:focus-visible]:ring-ring/50",
                      checked ? "border-primary bg-primary text-primary-foreground" : "bg-card text-muted-foreground",
                    )}
                  >
                    <input
                      type="checkbox"
                      name="hoursDays"
                      value={w.d}
                      checked={checked}
                      onChange={(e) => setDays((d) => (e.target.checked ? [...d, w.d] : d.filter((x) => x !== w.d)))}
                      className="sr-only"
                    />
                    <span className="font-medium">{w.en}</span>
                    <span lang="am" className="text-[10px] opacity-80">
                      {w.am}
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>
          <div className="flex flex-wrap items-end gap-3">
            <div className="space-y-1">
              <label htmlFor={`${id}-from`} className="text-xs text-muted-foreground">
                From
              </label>
              <Input id={`${id}-from`} type="time" name="hoursFrom" defaultValue={value?.from ?? "07:00"} className="w-32" />
            </div>
            <div className="space-y-1">
              <label htmlFor={`${id}-to`} className="text-xs text-muted-foreground">
                To
              </label>
              <Input id={`${id}-to`} type="time" name="hoursTo" defaultValue={value?.to ?? "11:00"} className="w-32" />
            </div>
            <p className="pb-2 text-xs text-muted-foreground">Café time (Addis Ababa).</p>
          </div>
        </div>
      )}
    </div>
  );
}

export type RowColumn = { key: string; label: string; placeholder?: string; lang?: string; inputMode?: "decimal" | "numeric"; className?: string };

/** An editable list of small rows (sizes, choices). Posts one hidden field with the rows as JSON. */
export function RowsField({
  name,
  label,
  hint,
  columns,
  value,
  max,
  addLabel,
  onChange,
}: {
  name: string;
  label: string;
  hint?: string;
  columns: RowColumn[];
  value: Record<string, string>[];
  max: number;
  addLabel: string;
  onChange?: (rows: Record<string, string>[]) => void;
}) {
  const empty = () => Object.fromEntries(columns.map((c) => [c.key, ""]));
  const [rows, setRowsState] = useState<Record<string, string>[]>(value.length ? value : [empty()]);
  const setRows = (next: Record<string, string>[]) => {
    setRowsState(next);
    onChange?.(next);
  };
  const move = (i: number, d: -1 | 1) => {
    const j = i + d;
    if (j < 0 || j >= rows.length) return;
    const next = [...rows];
    [next[i], next[j]] = [next[j], next[i]];
    setRows(next);
  };
  return (
    <fieldset className="space-y-2">
      <legend className="text-[13px] font-medium">{label}</legend>
      <input type="hidden" name={name} value={JSON.stringify(rows)} />
      <div className="overflow-x-auto">
        <table className="w-full min-w-[30rem] text-sm">
          <thead>
            <tr className="text-start text-[11px] text-muted-foreground">
              {columns.map((c) => (
                <th key={c.key} className="pe-2 pb-1 text-start font-medium">
                  {c.label}
                </th>
              ))}
              <th className="w-24" />
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i}>
                {columns.map((c) => (
                  <td key={c.key} className={cn("pe-2 pb-1.5", c.className)}>
                    <Input
                      value={r[c.key] ?? ""}
                      onChange={(e) => setRows(rows.map((x, k) => (k === i ? { ...x, [c.key]: e.target.value } : x)))}
                      placeholder={c.placeholder}
                      lang={c.lang}
                      inputMode={c.inputMode}
                      aria-label={`${c.label}, row ${i + 1}`}
                      className="h-8"
                    />
                  </td>
                ))}
                <td className="pb-1.5">
                  <div className="flex justify-end gap-0.5">
                    <Button type="button" variant="ghost" size="icon-sm" aria-label={`Move row ${i + 1} up`} disabled={i === 0} onClick={() => move(i, -1)}>
                      <ArrowUp />
                    </Button>
                    <Button type="button" variant="ghost" size="icon-sm" aria-label={`Move row ${i + 1} down`} disabled={i === rows.length - 1} onClick={() => move(i, 1)}>
                      <ArrowDown />
                    </Button>
                    <Button type="button" variant="ghost" size="icon-sm" aria-label={`Remove row ${i + 1}`} onClick={() => setRows(rows.length > 1 ? rows.filter((_, k) => k !== i) : [empty()])}>
                      <X />
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {rows.length < max && (
        <Button type="button" variant="outline" size="sm" onClick={() => setRows([...rows, empty()])}>
          <Plus /> {addLabel}
        </Button>
      )}
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </fieldset>
  );
}

/** Tabs whose panels all stay in the form (hidden, not unmounted), so every field is posted. */
export function FormTabs({ tabs, active, onChange, flagged }: { tabs: { key: string; label: string }[]; active: string; onChange: (k: string) => void; flagged?: string }) {
  return (
    <div role="tablist" aria-label="Item details" className="-mx-1 flex gap-1 overflow-x-auto border-b px-1 [scrollbar-width:none]">
      {tabs.map((t) => (
        <button
          key={t.key}
          type="button"
          role="tab"
          id={`tab-${t.key}`}
          aria-selected={active === t.key}
          aria-controls={`panel-${t.key}`}
          onClick={() => onChange(t.key)}
          className={cn(
            "relative -mb-px shrink-0 border-b-2 px-2.5 py-2 text-[13px] whitespace-nowrap transition-colors",
            active === t.key ? "border-primary font-medium text-foreground" : "border-transparent text-muted-foreground hover:text-foreground",
          )}
        >
          {t.label}
          {flagged === t.key && <span aria-label="has an error" className="ms-1 inline-block size-1.5 rounded-full bg-destructive align-middle" />}
        </button>
      ))}
    </div>
  );
}

export function TabPanel({ tab, active, children }: { tab: string; active: string; children: React.ReactNode }) {
  return (
    <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`} hidden={active !== tab} className="space-y-5 pt-4">
      {children}
    </div>
  );
}

/** A row of checkboxes, each posted as `name=value`. */
export function CheckGroup({ name, legend, options, checked, hint }: { name: string; legend: string; options: { key: string; label: string; am?: string }[]; checked: string[]; hint?: string }) {
  return (
    <fieldset className="space-y-2">
      <legend className="text-[13px] font-medium">{legend}</legend>
      <div className="grid grid-cols-2 gap-x-5 gap-y-2 sm:grid-cols-4">
        {options.map((o) => (
          <label key={o.key} className="flex items-center gap-2 text-sm">
            <input type="checkbox" name={name} value={o.key} defaultChecked={checked.includes(o.key)} className="size-4 accent-primary" />
            <span>
              {o.label}
              {o.am && (
                <span lang="am" className="ms-1 text-xs text-muted-foreground">
                  {o.am}
                </span>
              )}
            </span>
          </label>
        ))}
      </div>
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </fieldset>
  );
}
