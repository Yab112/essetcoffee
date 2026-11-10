"use client";

import { useRouter } from "next/navigation";
import { useOptimistic, useState, useTransition } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import type { InquiryStatus } from "@eset/shared/types/content";
import { cn } from "@/lib/utils";
import { deleteInquiry, updateInquiry } from "@/server/content-actions";
import { STATUS_LABELS } from "./inquiry-bits";
import { Panel } from "./kit";

const PIPELINE: InquiryStatus[] = ["new", "contacted", "samples_sent", "negotiating", "won"];

export function InquiryManage({
  id,
  status,
  starred,
  adminNote,
}: {
  id: string;
  status: InquiryStatus;
  starred: boolean;
  adminNote: string | null;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [busy, setBusy] = useState<string | null>(null);
  const [note, setNote] = useState(adminNote ?? "");
  const [confirmDelete, setConfirmDelete] = useState(false);
  // Status and star switch at once; the server confirms in the background.
  const [view, setView] = useOptimistic({ status, starred }, (cur, patch: { status?: InquiryStatus; starred?: boolean }) => ({ ...cur, ...patch }));
  const step = PIPELINE.indexOf(view.status);

  const save = (key: string, patch: Parameters<typeof updateInquiry>[1], message: string) => {
    setBusy(key);
    start(async () => {
      setView({ ...(patch.status && { status: patch.status }), ...(patch.starred !== undefined && { starred: patch.starred }) });
      try {
        await updateInquiry(id, patch);
        toast.success(message);
      } catch {
        toast.error("Could not save. Please try again.");
      } finally {
        setBusy(null);
      }
    });
  };

  return (
    <div className="space-y-4">
      <Panel
        title="Pipeline"
        action={
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={pending}
            onClick={() => save("star", { starred: !view.starred }, view.starred ? "Unstarred" : "Starred")}
            className={cn(view.starred && "text-amber-600 hover:text-amber-600")}
          >
            {busy === "star" ? <Loader2 className="animate-spin" /> : <span aria-hidden>{view.starred ? "★" : "☆"}</span>}
            {view.starred ? "Starred" : "Star"}
          </Button>
        }
      >
        <ol className="-mx-2 -mt-2">
          {PIPELINE.map((s, idx) => {
            const done = step >= 0 && idx < step;
            const current = s === view.status;
            return (
              <li key={s}>
                <button
                  type="button"
                  disabled={pending || current}
                  onClick={() => save(s, { status: s }, `Moved to ${STATUS_LABELS[s]}`)}
                  className={cn(
                    "group flex w-full items-center gap-3 px-2 py-1.5 text-start text-[13px] transition-colors",
                    current ? "bg-secondary font-semibold text-secondary-foreground" : "hover:bg-muted/60",
                  )}
                >
                  <span
                    className={cn(
                      "flex size-5 shrink-0 items-center justify-center border text-[11px] font-semibold tabular-nums",
                      current && "border-primary bg-primary text-primary-foreground",
                      done && "border-primary/40 bg-primary/10 text-primary",
                      !current && !done && "text-muted-foreground",
                    )}
                  >
                    {busy === s ? <Loader2 className="size-3 animate-spin" /> : done ? "✓" : idx + 1}
                  </span>
                  <span className="flex-1">{STATUS_LABELS[s]}</span>
                  {current && <span className="text-[11px] font-normal text-muted-foreground">Current</span>}
                </button>
              </li>
            );
          })}
        </ol>
        <div className="-mx-4 -mb-4 mt-2 flex gap-2 border-t px-4 py-3">
          <Button
            type="button"
            variant={view.status === "lost" ? "secondary" : "outline"}
            size="sm"
            className="flex-1"
            disabled={pending || view.status === "lost"}
            onClick={() => save("lost", { status: "lost" }, "Marked as lost")}
          >
            {busy === "lost" && <Loader2 className="animate-spin" />} Lost
          </Button>
          <Button
            type="button"
            variant={view.status === "archived" ? "secondary" : "outline"}
            size="sm"
            className="flex-1"
            disabled={pending || view.status === "archived"}
            onClick={() => save("archived", { status: "archived" }, "Archived")}
          >
            {busy === "archived" && <Loader2 className="animate-spin" />} Archive
          </Button>
        </div>
      </Panel>

      <Panel title="Internal note" description="Only your team sees this.">
        <div className="space-y-3">
          <Textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            rows={5}
            maxLength={4000}
            placeholder="Samples sent by DHL on…, waiting for cupping feedback"
          />
          <Button
            type="button"
            size="sm"
            disabled={pending || note === (adminNote ?? "")}
            onClick={() => save("note", { adminNote: note.trim() ? note : null }, "Note saved")}
          >
            {busy === "note" && <Loader2 className="animate-spin" />} Save note
          </Button>
        </div>
      </Panel>

      <section className="border bg-card p-2">
        {!confirmDelete ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="w-full justify-start text-destructive hover:text-destructive"
            onClick={() => setConfirmDelete(true)}
          >
            Delete inquiry
          </Button>
        ) : (
          <div className="space-y-2 bg-destructive/5 p-3">
            <p className="text-xs">Delete this inquiry permanently? Archiving keeps it out of the way without losing it.</p>
            <div className="flex gap-2">
              <Button
                type="button"
                size="sm"
                variant="destructive"
                disabled={pending}
                onClick={() => {
                  setBusy("delete");
                  start(async () => {
                    try {
                      await deleteInquiry(id);
                      toast.success("Inquiry deleted");
                      router.push("/admin/inquiries");
                    } catch {
                      toast.error("Could not delete.");
                      setBusy(null);
                    }
                  });
                }}
              >
                {busy === "delete" && <Loader2 className="animate-spin" />} Delete
              </Button>
              <Button type="button" size="sm" variant="outline" onClick={() => setConfirmDelete(false)}>
                Keep
              </Button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
