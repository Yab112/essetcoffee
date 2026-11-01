"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Archive, Check, Loader2, Star, Trash2, XCircle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import type { InquiryStatus } from "@/lib/db/content-entities";
import { cn } from "@/lib/utils";
import { deleteInquiry, updateInquiry } from "@/server/content-actions";
import { STATUS_LABELS } from "./inquiry-bits";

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
  const step = PIPELINE.indexOf(status);

  const save = (key: string, patch: Parameters<typeof updateInquiry>[1], message: string) => {
    setBusy(key);
    start(async () => {
      try {
        await updateInquiry(id, patch);
        toast.success(message);
        router.refresh();
      } catch {
        toast.error("Could not save. Please try again.");
      } finally {
        setBusy(null);
      }
    });
  };

  return (
    <div className="space-y-4">
      <section className="rounded-lg border bg-card">
        <header className="flex items-center justify-between border-b px-5 py-4">
          <h2 className="text-sm font-semibold">Pipeline</h2>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={pending}
            onClick={() => save("star", { starred: !starred }, starred ? "Unstarred" : "Starred")}
            className={cn(starred && "text-amber-600 hover:text-amber-600")}
          >
            {busy === "star" ? <Loader2 className="animate-spin" /> : <Star className={cn(starred && "fill-amber-400 text-amber-400")} />}
            {starred ? "Starred" : "Star"}
          </Button>
        </header>
        <ol className="p-3">
          {PIPELINE.map((s, idx) => {
            const done = step >= 0 && idx < step;
            const current = s === status;
            return (
              <li key={s}>
                <button
                  type="button"
                  disabled={pending || current}
                  onClick={() => save(s, { status: s }, `Moved to ${STATUS_LABELS[s]}`)}
                  className={cn(
                    "group flex w-full items-center gap-3 rounded-md px-2 py-2 text-start text-[13px] transition-colors",
                    current ? "bg-secondary font-semibold text-secondary-foreground" : "hover:bg-muted/60",
                  )}
                >
                  <span
                    className={cn(
                      "flex size-6 shrink-0 items-center justify-center rounded-full border text-[11px] font-semibold",
                      current && "border-primary bg-primary text-primary-foreground",
                      done && "border-primary/40 bg-primary/10 text-primary",
                      !current && !done && "text-muted-foreground",
                    )}
                  >
                    {busy === s ? <Loader2 className="size-3.5 animate-spin" /> : done ? <Check className="size-3.5" /> : idx + 1}
                  </span>
                  <span className="flex-1">{STATUS_LABELS[s]}</span>
                  {current && <span className="text-[11px] font-normal text-muted-foreground">Current</span>}
                </button>
              </li>
            );
          })}
        </ol>
        <div className="flex gap-2 border-t px-5 py-3">
          <Button
            type="button"
            variant={status === "lost" ? "secondary" : "outline"}
            size="sm"
            className="flex-1"
            disabled={pending || status === "lost"}
            onClick={() => save("lost", { status: "lost" }, "Marked as lost")}
          >
            {busy === "lost" ? <Loader2 className="animate-spin" /> : <XCircle />} Lost
          </Button>
          <Button
            type="button"
            variant={status === "archived" ? "secondary" : "outline"}
            size="sm"
            className="flex-1"
            disabled={pending || status === "archived"}
            onClick={() => save("archived", { status: "archived" }, "Archived")}
          >
            {busy === "archived" ? <Loader2 className="animate-spin" /> : <Archive />} Archive
          </Button>
        </div>
      </section>

      <section className="rounded-lg border bg-card">
        <header className="border-b px-5 py-4">
          <h2 className="text-sm font-semibold">Internal note</h2>
          <p className="mt-0.5 text-xs text-muted-foreground">Only your team sees this.</p>
        </header>
        <div className="space-y-3 p-5">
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
      </section>

      <section className="rounded-lg border bg-card p-3">
        {!confirmDelete ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="w-full justify-start text-destructive hover:text-destructive"
            onClick={() => setConfirmDelete(true)}
          >
            <Trash2 /> Delete inquiry
          </Button>
        ) : (
          <div className="space-y-2 rounded-md border border-destructive/30 bg-destructive/5 p-3">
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
