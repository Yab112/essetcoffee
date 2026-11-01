"use client";

import { useState, useTransition } from "react";
import { Loader2, Lightbulb, Star, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { deleteFeedback, updateFeedback, type FeedbackPatch } from "@/server/admin-actions";
import { AlertDialog, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { FEEDBACK_STATUSES, STATUS_LABELS, type FeedbackStatus } from "@/lib/validation";
import { ConfirmDelete, type Cat } from "./feedback-actions";

type Props = {
  feedback: { id: string; status: FeedbackStatus; categoryId: string | null; starred: boolean; adminNote: string | null };
  categories: Cat[];
  weakAreas: string[];
};

export function FeedbackManagePanel({ feedback, categories, weakAreas }: Props) {
  const [pending, start] = useTransition();
  const [note, setNote] = useState(feedback.adminNote ?? "");
  const noteDirty = note !== (feedback.adminNote ?? "");

  const save = (patch: FeedbackPatch, msg = "Saved") =>
    start(async () => {
      try {
        await updateFeedback(feedback.id, patch);
        toast.success(msg);
      } catch {
        toast.error("Couldn't save changes");
      }
    });

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          Manage
          {pending && <Loader2 className="size-4 animate-spin text-muted-foreground" />}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="space-y-2">
          <Label>Status</Label>
          <div className="grid grid-cols-2 gap-1.5">
            {FEEDBACK_STATUSES.map((s) => (
              <Button
                key={s}
                variant={feedback.status === s ? "default" : "outline"}
                size="sm"
                disabled={pending}
                onClick={() => feedback.status !== s && save({ status: s }, `Marked as ${STATUS_LABELS[s].toLowerCase()}`)}
              >
                {STATUS_LABELS[s]}
              </Button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <Label>Category</Label>
          {weakAreas.length > 0 && !feedback.categoryId && (
            <p className="flex items-start gap-1.5 rounded-lg bg-muted px-2.5 py-2 text-xs text-muted-foreground">
              <Lightbulb className="mt-px size-3.5 shrink-0 text-neutral" />
              Low scores on {weakAreas.join(", ")}
            </p>
          )}
          <div className="flex flex-wrap gap-1.5">
            {categories.map((c) => {
              const on = feedback.categoryId === c.id;
              return (
                <button
                  key={c.id}
                  disabled={pending}
                  onClick={() => save({ categoryId: on ? null : c.id }, on ? "Category removed" : `Moved to ${c.name}`)}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-all disabled:opacity-60",
                    on ? "shadow-sm" : "text-muted-foreground hover:text-foreground",
                  )}
                  style={on ? { color: c.color, borderColor: c.color, backgroundColor: `${c.color}18` } : undefined}
                >
                  <span className="size-2 rounded-full" style={{ background: c.color }} />
                  {c.name}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="note">Internal note</Label>
          <Textarea
            id="note"
            rows={4}
            value={note}
            maxLength={2000}
            placeholder="Follow-up actions, who handled it…"
            onChange={(e) => setNote(e.target.value)}
            className="resize-none"
          />
          {noteDirty && (
            <div className="flex justify-end gap-2">
              <Button variant="ghost" size="sm" onClick={() => setNote(feedback.adminNote ?? "")}>
                Cancel
              </Button>
              <Button size="sm" disabled={pending} onClick={() => save({ adminNote: note.trim() || null }, "Note saved")}>
                Save note
              </Button>
            </div>
          )}
        </div>

        <div className="flex gap-2 border-t pt-4">
          <Button
            variant="outline"
            className={cn("flex-1", feedback.starred && "text-amber-600 dark:text-amber-400")}
            disabled={pending}
            onClick={() => save({ starred: !feedback.starred }, feedback.starred ? "Unstarred" : "Starred")}
          >
            <Star className={cn(feedback.starred && "fill-current")} />
            {feedback.starred ? "Starred" : "Star"}
          </Button>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="destructive" disabled={pending}>
                <Trash2 /> Delete
              </Button>
            </AlertDialogTrigger>
            <ConfirmDelete count={1} onConfirm={() => start(() => deleteFeedback(feedback.id, "/admin/feedback").then(() => {}))} />
          </AlertDialog>
        </div>
      </CardContent>
    </Card>
  );
}
