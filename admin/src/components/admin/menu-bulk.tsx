"use client";

import { useState, useTransition } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@eset/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@eset/ui/dialog";
import { Input } from "@eset/ui/input";
import { cn } from "@eset/ui/utils";
import type { PriceScope } from "@api/ops/menu-actions";
import type { MenuSectionWithItems } from "@/lib/data/menu";
import { applyPriceChange, previewPriceChange } from "@/server/menu-actions";
import { Notice } from "./kit";

type Preview = { total: number; changed: number; examples: { name: string; before: string; after: string }[] };

/** Raise or lower prices by a percentage: pick what, preview how many change, then confirm. */
export function PriceChangeDialog({
  open,
  onOpenChange,
  sections,
  selected,
  onDone,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  sections: MenuSectionWithItems[];
  selected: string[];
  onDone: () => void;
}) {
  const [kind, setKind] = useState<PriceScope["kind"]>(selected.length ? "items" : "all");
  const [sectionId, setSectionId] = useState(sections[0]?.id ?? "");
  const [percent, setPercent] = useState("");
  const [preview, setPreview] = useState<Preview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const scope = (): PriceScope => (kind === "items" ? { kind, ids: selected } : kind === "section" ? { kind, id: sectionId } : { kind: "all" });
  const pct = Number(percent.replace(",", ".").replace("%", "").replace("−", "-").trim());
  const reset = () => (setPreview(null), setError(null));

  const check = () =>
    start(async () => {
      setError(null);
      if (!percent.trim() || !Number.isFinite(pct)) return setError("Give a percentage, like 10 or -5");
      const r = await previewPriceChange(scope(), pct).catch((e: Error) => ({ error: e.message }));
      if ("error" in r) return setError(r.error ?? "Couldn’t check that");
      setPreview(r);
    });

  const apply = () =>
    start(async () => {
      if (!preview) return;
      const r = await applyPriceChange(scope(), pct, preview.changed).catch((e: Error) => ({ error: e.message }));
      if ("error" in r && r.error) return (setError(r.error), setPreview(null));
      toast.success(`Prices updated for ${preview.changed} item${preview.changed === 1 ? "" : "s"}`);
      onDone();
      onOpenChange(false);
    });

  const choices: { k: PriceScope["kind"]; label: string; disabled?: boolean }[] = [
    { k: "items", label: `Selected items (${selected.length})`, disabled: !selected.length },
    { k: "section", label: "One section", disabled: !sections.length },
    { k: "all", label: "The whole menu" },
  ];

  return (
    <Dialog open={open} onOpenChange={(o) => (onOpenChange(o), o || reset())}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Change prices</DialogTitle>
          <DialogDescription>New prices are rounded to whole birr. Offer prices and cost prices stay as they are; an offer that is no longer below the new price is removed.</DialogDescription>
        </DialogHeader>

        {!preview ? (
          <div className="space-y-4">
            <fieldset className="space-y-2">
              <legend className="text-[13px] font-medium">Which items</legend>
              {choices.map((c) => (
                <label key={c.k} className={cn("flex items-center gap-2 text-sm", c.disabled && "opacity-50")}>
                  <input type="radio" name="scope" checked={kind === c.k} disabled={c.disabled} onChange={() => (setKind(c.k), reset())} className="accent-primary" />
                  {c.label}
                  {c.k === "section" && kind === "section" && (
                    <select value={sectionId} onChange={(e) => (setSectionId(e.target.value), reset())} className="native-select ms-2 h-8" aria-label="Section">
                      {sections.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                  )}
                </label>
              ))}
            </fieldset>
            <div className="space-y-1.5">
              <label htmlFor="pc-pct" className="text-[13px] font-medium">
                Change by (%)
              </label>
              <Input
                id="pc-pct"
                value={percent}
                onChange={(e) => (setPercent(e.target.value), reset())}
                onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), check())}
                inputMode="decimal"
                placeholder="10"
                className="w-32"
              />
              <p className="text-xs text-muted-foreground">10 raises prices by 10%. -5 lowers them by 5%.</p>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <p className="text-sm">
              <strong className="tabular-nums">{preview.changed}</strong> of {preview.total} item{preview.total === 1 ? "" : "s"} will get a new price ({pct > 0 ? "+" : ""}
              {pct}%).
            </p>
            {preview.examples.length > 0 && (
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Item</th>
                    <th>Now</th>
                    <th>New</th>
                  </tr>
                </thead>
                <tbody>
                  {preview.examples.map((x) => (
                    <tr key={x.name}>
                      <td>{x.name}</td>
                      <td className="tabular-nums text-muted-foreground">{x.before}</td>
                      <td className="font-medium tabular-nums">{x.after}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            {preview.changed > preview.examples.length && <p className="text-xs text-muted-foreground">And {preview.changed - preview.examples.length} more.</p>}
          </div>
        )}

        {error && <Notice tone="critical">{error}</Notice>}
        <DialogFooter>
          {preview ? (
            <>
              <Button variant="outline" onClick={() => setPreview(null)} disabled={pending}>
                Back
              </Button>
              <Button onClick={apply} disabled={pending || preview.changed === 0}>
                {pending && <Loader2 className="animate-spin" />}
                Change {preview.changed} price{preview.changed === 1 ? "" : "s"}
              </Button>
            </>
          ) : (
            <>
              <Button variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button onClick={check} disabled={pending}>
                {pending && <Loader2 className="animate-spin" />}
                Preview
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
