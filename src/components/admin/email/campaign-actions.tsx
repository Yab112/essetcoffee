"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Loader2 } from "lucide-react";
import { Notice } from "@/components/admin/kit";
import { Button } from "@/components/ui/button";
import { cancelCampaign, deleteCampaign, duplicateCampaign, runQueueNow, type EmailResult } from "@/server/email-actions";

/** Buttons on a campaign that is no longer a draft (or on a draft's header). */
export function CampaignActions({ id, status, canWrite, canSend }: { id: string; status: string; canWrite: boolean; canSend: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [result, setResult] = useState<EmailResult | null>(null);
  const [, start] = useTransition();

  const act = (key: string, fn: () => Promise<EmailResult>, confirmText?: string) => {
    if (confirmText && !window.confirm(confirmText)) return;
    setBusy(key);
    setResult(null);
    start(async () => {
      try {
        const r = await fn();
        setResult(r);
        if (r.ok && key === "duplicate" && r.id) router.push(`/admin/email/campaigns/${r.id}`);
        else if (r.ok && key === "delete") router.push("/admin/email/campaigns");
        else router.refresh();
      } catch {
        setResult({ ok: false, error: "Something went wrong. Please try again." });
      } finally {
        setBusy(null);
      }
    });
  };

  const spin = (k: string) => busy === k && <Loader2 className="animate-spin" />;

  return (
    <div className="flex flex-col items-end gap-2">
      <div className="flex flex-wrap justify-end gap-2">
        {canSend && (status === "sending" || status === "scheduled") && (
          <Button size="sm" variant="outline" disabled={!!busy} onClick={() => act("cancel", () => cancelCampaign(id), status === "sending" ? "Stop sending? Emails already sent stay sent." : "Unschedule this campaign?")}>
            {spin("cancel")}
            {status === "sending" ? "Stop sending" : "Unschedule"}
          </Button>
        )}
        {canSend && status === "sending" && (
          <Button size="sm" variant="outline" disabled={!!busy} onClick={() => act("run", () => runQueueNow())}>
            {spin("run")}
            Send next batches now
          </Button>
        )}
        {canWrite && (
          <Button size="sm" variant="outline" disabled={!!busy} onClick={() => act("duplicate", () => duplicateCampaign(id))}>
            {spin("duplicate")}
            Duplicate
          </Button>
        )}
        {canWrite && status !== "sending" && status !== "scheduled" && (
          <Button size="sm" variant="ghost" className="text-destructive" disabled={!!busy} onClick={() => act("delete", () => deleteCampaign(id), "Delete this campaign and its send history?")}>
            {spin("delete")}
            Delete
          </Button>
        )}
      </div>
      {result && <Notice tone={result.ok ? "good" : "critical"}>{result.ok ? result.message : result.error}</Notice>}
    </div>
  );
}
