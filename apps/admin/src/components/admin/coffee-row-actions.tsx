"use client";

import { useOptimistic, useState, useTransition } from "react";
import { toast } from "sonner";
import { Switch } from "@/components/ui/switch";
import { setCoffeeFlags } from "@/server/content-actions";
import { useCan } from "./staff-context";

/**
 * Inline availability / publish controls on the coffees table. The control
 * switches at once (optimistic). A change here is usually a request for
 * approval, so after sending it keeps showing the requested value with a
 * "waiting" line until a second person decides; the live value comes back if
 * sending fails.
 *
 * `options` (availability labels) come from the server so this file stays
 * free of database and dictionary imports and the client bundle stays small.
 */
export function CoffeeRowActions({
  id,
  status,
  published,
  part,
  options = [],
}: {
  id: string;
  status: string;
  published: boolean;
  part: "status" | "published";
  options?: { value: string; label: string }[];
}) {
  const [pending, start] = useTransition();
  const allowed = useCan("content.edit");
  const live = part === "published" ? published : status;
  const [requested, setRequested] = useState<string | boolean | null>(null);
  const [shown, setShown] = useOptimistic<string | boolean>(requested ?? live);

  const save = (value: string | boolean) =>
    start(async () => {
      setShown(value);
      try {
        const res = await setCoffeeFlags(id, part === "published" ? { published: value as boolean } : { status: value as string });
        if (!res.ok) {
          toast.error(res.error);
          return;
        }
        toast.success(res.message);
        setRequested(res.pending && value !== live ? value : null);
      } catch {
        toast.error("Could not send the change. Please try again.");
      }
    });

  const waitingLine = requested !== null && !pending && (
    <span className="mt-0.5 block text-[11px] text-amber-800 dark:text-amber-300">Waiting for approval</span>
  );

  if (part === "published")
    return (
      <span className="inline-flex flex-col items-end">
        <Switch
          checked={shown as boolean}
          disabled={pending || !allowed}
          onCheckedChange={(v) => save(v)}
          aria-label={shown ? "Published: ask to hide" : "Hidden: ask to publish"}
        />
        {waitingLine}
      </span>
    );

  return (
    <span className="block">
      <select value={shown as string} disabled={pending || !allowed} onChange={(e) => save(e.target.value)} aria-label="Availability" className="native-select">
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      {waitingLine}
    </span>
  );
}
