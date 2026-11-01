"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cancelApproval, decideApproval, type AccessResult } from "@/server/access-actions";
import { Notice } from "./kit";

/** Note + Approve / Reject for someone who may decide; Cancel for the person who asked. */
export function ApprovalDecide({ id, canDecide, why, isMine }: { id: string; canDecide: boolean; why: string | null; isMine: boolean }) {
  const [note, setNote] = useState("");
  const [result, setResult] = useState<AccessResult | null>(null);
  const [pending, start] = useTransition();
  // The card leaves the "Waiting" list once decided, so confirm with a toast too.
  const finish = (r: AccessResult) => {
    setResult(r);
    if (r.ok) toast.success(r.message);
  };

  if (result?.ok) return <Notice tone="good">{result.message}</Notice>;

  return (
    <div className="space-y-2">
      {canDecide ? (
        <>
          <Textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            rows={2}
            placeholder="Note (required to reject; optional to approve)"
            aria-label="Decision note"
            className="min-h-0 bg-card"
          />
          <div className="flex flex-wrap gap-2">
            <Button size="sm" disabled={pending} onClick={() => start(async () => finish(await decideApproval(id, true, note)))}>
              Approve and carry out
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="border-destructive/30 text-destructive hover:bg-destructive/10 hover:text-destructive"
              disabled={pending}
              onClick={() =>
                note.trim()
                  ? start(async () => finish(await decideApproval(id, false, note)))
                  : setResult({ ok: false, error: "Add a short note saying why it is rejected." })
              }
            >
              Reject
            </Button>
          </div>
        </>
      ) : (
        why && <p className="text-[11px] text-muted-foreground">{why}</p>
      )}
      {isMine && (
        <Button size="sm" variant="outline" disabled={pending} onClick={() => start(async () => finish(await cancelApproval(id)))}>
          Cancel my request
        </Button>
      )}
      {result && !result.ok && <Notice tone="critical">{result.error}</Notice>}
    </div>
  );
}
