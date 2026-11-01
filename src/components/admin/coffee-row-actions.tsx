"use client";

import { useOptimistic, useTransition } from "react";
import { toast } from "sonner";
import { Switch } from "@/components/ui/switch";
import { COFFEE_STATUSES } from "@/lib/db/content-entities";
import en from "@/lib/i18n/dictionaries/en";
import { setCoffeeFlags } from "@/server/content-actions";

/** Inline status / publish controls on the coffees table. */
export function CoffeeRowActions({
  id,
  status,
  published,
  part,
}: {
  id: string;
  status: string;
  published: boolean;
  part: "status" | "published";
}) {
  const [, start] = useTransition();
  const [opt, setOpt] = useOptimistic({ status, published });

  const save = (patch: { status?: string; published?: boolean }) =>
    start(async () => {
      setOpt((o) => ({ ...o, ...patch }));
      try {
        await setCoffeeFlags(id, patch);
        toast.success("Updated on the website");
      } catch {
        toast.error("Could not save");
      }
    });

  if (part === "published") return <Switch checked={opt.published} onCheckedChange={(v) => save({ published: v })} aria-label="Published" />;

  return (
    <select
      value={opt.status}
      onChange={(e) => save({ status: e.target.value })}
      aria-label="Availability"
      className="h-8 rounded-md border border-input bg-transparent px-2 text-xs"
    >
      {COFFEE_STATUSES.map((s) => (
        <option key={s} value={s}>
          {en.status[s]}
        </option>
      ))}
    </select>
  );
}
