"use client";

import { useActionState, useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { Loader2, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { deleteCategory, saveCategory } from "@/server/admin-actions";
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
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

type Category = { id: string; name: string; color: string; description: string | null; count: number };

const SWATCHES = ["#c2410c", "#a16207", "#15803d", "#0f766e", "#0369a1", "#4f46e5", "#7c3aed", "#be185d", "#57534e"];

export function CategoryManager({ categories }: { categories: Category[] }) {
  const [editing, setEditing] = useState<Category | "new" | null>(null);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">Group feedback so the right team can follow up.</p>
        <Button onClick={() => setEditing("new")}>
          <Plus /> New category
        </Button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {categories.map((c) => (
          <div key={c.id} className="group relative flex items-start gap-3 overflow-hidden rounded-xl border bg-card p-4">
            <span className="absolute inset-y-0 left-0 w-1" style={{ background: c.color }} />
            <span
              className="flex size-10 shrink-0 items-center justify-center rounded-lg font-heading text-lg font-semibold"
              style={{ color: c.color, backgroundColor: `${c.color}18` }}
            >
              {c.name.charAt(0)}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium">{c.name}</p>
              <p className="line-clamp-1 text-xs text-muted-foreground">{c.description || "No description"}</p>
              <Link href={`/admin/feedback?category=${c.id}`} className="mt-1.5 inline-block text-xs font-medium text-primary hover:underline">
                {c.count} response{c.count === 1 ? "" : "s"} →
              </Link>
            </div>
            <div className="flex gap-0.5 sm:opacity-0 sm:transition-opacity sm:group-focus-within:opacity-100 sm:group-hover:opacity-100">
              <Button variant="ghost" size="icon-sm" aria-label="Edit" onClick={() => setEditing(c)}>
                <Pencil />
              </Button>
              <DeleteCategory category={c} />
            </div>
          </div>
        ))}
      </div>

      <Dialog open={editing !== null} onOpenChange={(o) => !o && setEditing(null)}>
        {editing !== null && (
          <CategoryForm
            key={editing === "new" ? "new" : editing.id}
            category={editing === "new" ? null : editing}
            onDone={() => setEditing(null)}
          />
        )}
      </Dialog>
    </div>
  );
}

function CategoryForm({ category, onDone }: { category: Category | null; onDone: () => void }) {
  const [state, action, pending] = useActionState(saveCategory, undefined);
  const [color, setColor] = useState(category?.color ?? SWATCHES[0]);

  useEffect(() => {
    if (state?.ok) {
      toast.success(category ? "Category updated" : "Category created");
      onDone();
    }
  }, [state, category, onDone]);

  return (
    <DialogContent className="sm:max-w-md">
      <form action={action} className="space-y-5">
        <DialogHeader>
          <DialogTitle>{category ? "Edit category" : "New category"}</DialogTitle>
          <DialogDescription>Categories help you sort and report on feedback.</DialogDescription>
        </DialogHeader>
        {category && <input type="hidden" name="id" value={category.id} />}
        <input type="hidden" name="color" value={color} />
        <div className="space-y-2">
          <Label htmlFor="cat-name">Name</Label>
          <Input id="cat-name" name="name" defaultValue={category?.name} maxLength={60} required autoFocus />
        </div>
        <div className="space-y-2">
          <Label htmlFor="cat-desc">Description</Label>
          <Input id="cat-desc" name="description" defaultValue={category?.description ?? ""} maxLength={200} />
        </div>
        <div className="space-y-2">
          <Label>Color</Label>
          <div className="flex flex-wrap gap-2">
            {SWATCHES.map((s) => (
              <button
                key={s}
                type="button"
                aria-label={s}
                onClick={() => setColor(s)}
                className={cn(
                  "size-8 rounded-full ring-offset-2 ring-offset-background transition-transform hover:scale-110",
                  color === s && "ring-2 ring-foreground",
                )}
                style={{ background: s }}
              />
            ))}
          </div>
        </div>
        {state?.error && <p className="text-sm text-destructive">{state.error}</p>}
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onDone}>
            Cancel
          </Button>
          <Button type="submit" disabled={pending}>
            {pending && <Loader2 className="animate-spin" />}
            Save
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  );
}

function DeleteCategory({ category }: { category: Category }) {
  const [pending, start] = useTransition();
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant="ghost" size="icon-sm" aria-label="Delete" disabled={pending} className="hover:text-destructive">
          <Trash2 />
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete “{category.name}”?</AlertDialogTitle>
          <AlertDialogDescription>
            {category.count > 0
              ? `${category.count} response${category.count === 1 ? "" : "s"} will become uncategorized. The feedback itself is kept.`
              : "No feedback uses this category."}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            onClick={() =>
              start(async () => {
                await deleteCategory(category.id);
                toast.success("Category deleted");
              })
            }
          >
            Delete
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
