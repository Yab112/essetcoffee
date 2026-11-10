"use client";

import { createContext, useContext, useTransition } from "react";
import { Archive, Check, CircleDot, Eye, MoreHorizontal, Star, Tag, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { deleteFeedback, updateFeedback, type FeedbackPatch } from "@/server/admin-actions";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { STATUS_LABELS, type FeedbackStatus } from "@eset/shared/feedback-status";

export type Cat = { id: string; name: string; color: string };

const STATUS_ICONS: Record<FeedbackStatus, React.ComponentType<{ className?: string }>> = {
  new: CircleDot,
  in_review: Eye,
  resolved: Check,
  archived: Archive,
};

/** Lets a list show a change before the server confirms it (see FeedbackTable). */
export const FeedbackOptimistic = createContext<(ids: string[], change: FeedbackPatch | "delete") => void>(() => {});

export function useFeedbackMutation() {
  const [pending, start] = useTransition();
  const apply = useContext(FeedbackOptimistic);
  const list = (ids: string | string[]) => (Array.isArray(ids) ? ids : [ids]);
  const run = (ids: string | string[], patch: FeedbackPatch, message?: string) =>
    start(async () => {
      apply(list(ids), patch);
      try {
        await updateFeedback(ids, patch);
        if (message) toast.success(message);
      } catch {
        toast.error("Couldn't save changes");
      }
    });
  const remove = (ids: string | string[], onDone?: () => void) =>
    start(async () => {
      apply(list(ids), "delete");
      try {
        await deleteFeedback(ids);
        toast.success("Deleted");
        onDone?.();
      } catch {
        toast.error("Couldn't delete");
      }
    });
  return { pending, run, remove };
}

export function StarButton({ id, starred, className }: { id: string; starred: boolean; className?: string }) {
  const { pending, run } = useFeedbackMutation();
  return (
    <Button
      variant="ghost"
      size="icon-sm"
      disabled={pending}
      aria-label={starred ? "Unstar" : "Star"}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        run(id, { starred: !starred });
      }}
      className={cn(starred ? "text-amber-500" : "text-muted-foreground/60 hover:text-amber-500", className)}
    >
      <Star className={cn("size-4", starred && "fill-current")} />
    </Button>
  );
}

/** Status + category submenu items, shared by row and bulk menus. */
function PatchItems({ categories, onPatch }: { categories: Cat[]; onPatch: (p: FeedbackPatch, msg: string) => void }) {
  return (
    <>
      <DropdownMenuSub>
        <DropdownMenuSubTrigger>
          <CircleDot /> Set status
        </DropdownMenuSubTrigger>
        <DropdownMenuSubContent>
          {(Object.keys(STATUS_LABELS) as FeedbackStatus[]).map((s) => {
            const Icon = STATUS_ICONS[s];
            return (
              <DropdownMenuItem key={s} onSelect={() => onPatch({ status: s }, `Marked as ${STATUS_LABELS[s].toLowerCase()}`)}>
                <Icon /> {STATUS_LABELS[s]}
              </DropdownMenuItem>
            );
          })}
        </DropdownMenuSubContent>
      </DropdownMenuSub>
      <DropdownMenuSub>
        <DropdownMenuSubTrigger>
          <Tag /> Categorize
        </DropdownMenuSubTrigger>
        <DropdownMenuSubContent>
          {categories.map((c) => (
            <DropdownMenuItem key={c.id} onSelect={() => onPatch({ categoryId: c.id }, `Moved to ${c.name}`)}>
              <span className="size-2.5" style={{ background: c.color }} />
              {c.name}
            </DropdownMenuItem>
          ))}
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={() => onPatch({ categoryId: null }, "Category removed")}>
            Remove category
          </DropdownMenuItem>
        </DropdownMenuSubContent>
      </DropdownMenuSub>
    </>
  );
}

export function RowMenu({ id, categories }: { id: string; categories: Cat[] }) {
  const { pending, run, remove } = useFeedbackMutation();
  return (
    <AlertDialog>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon-sm" disabled={pending} aria-label="Actions" onClick={(e) => e.stopPropagation()}>
            <MoreHorizontal />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-48" onClick={(e) => e.stopPropagation()}>
          <PatchItems categories={categories} onPatch={(p, msg) => run(id, p, msg)} />
          <DropdownMenuSeparator />
          <AlertDialogTrigger asChild>
            <DropdownMenuItem variant="destructive">
              <Trash2 /> Delete
            </DropdownMenuItem>
          </AlertDialogTrigger>
        </DropdownMenuContent>
      </DropdownMenu>
      <ConfirmDelete count={1} onConfirm={() => remove(id)} />
    </AlertDialog>
  );
}

export function BulkBar({ ids, categories, onClear }: { ids: string[]; categories: Cat[]; onClear: () => void }) {
  const { pending, run, remove } = useFeedbackMutation();
  if (ids.length === 0) return null;
  return (
    <div className="fixed inset-x-0 bottom-4 z-40 flex justify-center px-4">
      <div className="flex animate-in items-center gap-1 border border-foreground/20 bg-popover p-1.5 pl-4 text-popover-foreground duration-200 slide-in-from-bottom-4 fade-in">
        <span className="mr-2 text-sm font-medium tabular-nums">{ids.length} selected</span>
        <AlertDialog>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button size="sm" disabled={pending}>
                Actions
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="center" side="top" className="w-48">
              <DropdownMenuLabel>Apply to {ids.length}</DropdownMenuLabel>
              <PatchItems
                categories={categories}
                onPatch={(p, msg) => {
                  run(ids, p, msg);
                  onClear();
                }}
              />
              <DropdownMenuItem
                onSelect={() => {
                  run(ids, { starred: true }, "Starred");
                  onClear();
                }}
              >
                <Star /> Star
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <AlertDialogTrigger asChild>
                <DropdownMenuItem variant="destructive">
                  <Trash2 /> Delete
                </DropdownMenuItem>
              </AlertDialogTrigger>
            </DropdownMenuContent>
          </DropdownMenu>
          <ConfirmDelete count={ids.length} onConfirm={() => remove(ids, onClear)} />
        </AlertDialog>
        <Button size="sm" variant="ghost" onClick={onClear}>
          Cancel
        </Button>
      </div>
    </div>
  );
}

export function ConfirmDelete({ count, onConfirm }: { count: number; onConfirm: () => void }) {
  return (
    <AlertDialogContent>
      <AlertDialogHeader>
        <AlertDialogTitle>Delete {count === 1 ? "this response" : `${count} responses`}?</AlertDialogTitle>
        <AlertDialogDescription>
          This permanently removes the feedback. Consider archiving instead if you might need it later.
        </AlertDialogDescription>
      </AlertDialogHeader>
      <AlertDialogFooter>
        <AlertDialogCancel>Cancel</AlertDialogCancel>
        <AlertDialogAction variant="destructive" onClick={onConfirm}>
          Delete
        </AlertDialogAction>
      </AlertDialogFooter>
    </AlertDialogContent>
  );
}
