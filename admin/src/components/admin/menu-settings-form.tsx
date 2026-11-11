"use client";

import { useActionState, useEffect, useRef } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@eset/ui/button";
import { Input } from "@eset/ui/input";
import { Textarea } from "@eset/ui/textarea";
import type { MenuSettings } from "@eset/core/types/menu";
import { saveMenuSettings } from "@/server/menu-actions";
import { Notice, Panel } from "./kit";
import { useKeepSubmit } from "./menu-fields";

export function MenuSettingsForm({ settings, canManage }: { settings: MenuSettings; canManage: boolean }) {
  const [state, action, pending] = useActionState(saveMenuSettings, undefined);
  const submit = useKeepSubmit(action);
  const handled = useRef<typeof state>(undefined);
  useEffect(() => {
    if (!state?.ok || handled.current === state) return;
    handled.current = state;
    toast.success("Menu settings saved");
  }, [state]);
  return (
    <form onSubmit={submit} className="max-w-2xl space-y-6">
      {!canManage && <Notice>You can look at these settings. To change them, you need the “Manage the café menu” permission.</Notice>}
      <fieldset disabled={!canManage} className="space-y-6">
        <Panel title="Footer note" description="Shown at the bottom of the guest menu, only when you write something. For example a note about VAT or service charge.">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="mset-note" className="text-[13px] font-medium">
                English
              </label>
              <Textarea id="mset-note" name="footerNote" defaultValue={settings.footerNote ?? ""} maxLength={300} rows={3} placeholder="Prices include 15% VAT." />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="mset-note-am" className="text-[13px] font-medium">
                Amharic
              </label>
              <Textarea id="mset-note-am" name="footerNoteAm" lang="am" defaultValue={settings.footerNoteAm ?? ""} maxLength={300} rows={3} />
            </div>
          </div>
        </Panel>
        <Panel title="Daily sold-out reset" description="At this time every day, every item marked sold out becomes available again. Leave empty to switch it off.">
          <div className="flex flex-wrap items-end gap-3">
            <div className="space-y-1.5">
              <label htmlFor="mset-reset" className="text-[13px] font-medium">
                Time
              </label>
              <Input id="mset-reset" type="time" name="soldOutResetAt" defaultValue={settings.soldOutResetAt ?? ""} className="w-36" />
            </div>
            <p className="pb-2 text-xs text-muted-foreground">Café time (Addis Ababa), 24-hour clock. It runs within a few minutes of the time.</p>
          </div>
        </Panel>
      </fieldset>
      {state?.error && <Notice tone="critical">{state.error}</Notice>}
      {canManage && (
        <Button type="submit" disabled={pending}>
          {pending && <Loader2 className="animate-spin" />}
          Save
        </Button>
      )}
    </form>
  );
}
