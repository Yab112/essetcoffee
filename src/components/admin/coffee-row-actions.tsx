"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { Switch } from "@/components/ui/switch";
import { COFFEE_STATUSES } from "@/lib/db/content-entities";
import en from "@/lib/i18n/dictionaries/en";
import { setCoffeeFlags } from "@/server/content-actions";

/**
 * Inline availability / publish controls on the coffees table. A change here
 * is a request for approval, so the control keeps showing the live value; the
 * outcome is reported in a toast and the row shows "Change waiting".
 */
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
  const [pending, start] = useTransition();

  const save = (patch: { status?: string; published?: boolean }) =>
    start(async () => {
      try {
        const res = await setCoffeeFlags(id, patch);
        if (res.ok) toast.success(res.message);
        else toast.error(res.error);
      } catch {
        toast.error("Could not send the change. Please try again.");
      }
    });

  if (part === "published")
    return (
      <Switch
        checked={published}
        disabled={pending}
        onCheckedChange={(v) => save({ published: v })}
        aria-label={published ? "Published: ask to hide" : "Hidden: ask to publish"}
      />
    );

  return (
    <select
      value={status}
      disabled={pending}
      onChange={(e) => save({ status: e.target.value })}
      aria-label="Availability"
      className="native-select"
    >
      {COFFEE_STATUSES.map((s) => (
        <option key={s} value={s}>
          {en.status[s]}
        </option>
      ))}
    </select>
  );
}
