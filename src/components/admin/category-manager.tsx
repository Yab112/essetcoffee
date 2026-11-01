"use client";

import { useActionState, useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { Loader2, Pencil, Trash2 } from "lucide-react";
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
import { TableCaption } from "./content-bits";
import { EmptyState, Notice } from "./kit";

type Category = { id: string; name: string; color: string; description: string | null; count: number };

const SWATCHES = ["#c2410c", "#a16207", "#15803d", "#0f766e", "#0369a1", "#4f46e5", "#7c3aed", "#be185d", "#57534e"];

export function CategoryManager({ categories }: { categories: Category[] }) {
  const [editing, setEditing] = useState<Category | "new" | null>(null);

  return (
    <div>
      <TableCaption>
        <span>
          {categories.length} {categories.length === 1 ? "category" : "categories"}
        </span>
        <Button size="sm" onClick={() => setEditing("new")}>
          New category
        </Button>
      </TableCaption>

      {categories.length === 0 ? (
        <EmptyState title="No categories yet">Add one to start sorting guest feedback.</EmptyState>
      ) : (
        <div className="overflow-x-auto">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Category</th>
                <th>Description</th>
                <th className="text-end">Responses</th>
                <th className="w-20" />
              </tr>
            </thead>
            <tbody>
              {categories.map((c) => (
                <tr key={c.id}>
                  <td>
                    <span className="flex items-center gap-2 font-medium">
                      <span aria-hidden className="size-3 shrink-0" style={{ background: c.color }} />
                      {c.name}
                    </span>
                  </td>
                  <td className="text-muted-foreground">{c.description || "—"}</td>
                  <td className="text-end tabular-nums">
                    <Link href={`/admin/feedback?category=${c.id}`} className="text-primary hover:underline">
                      {c.count}
                    </Link>
                  </td>
                  <td>
                    <div className="-my-1 flex justify-end gap-0.5">
                      <Button variant="ghost" size="icon-sm" aria-label={`Edit ${c.name}`} onClick={() => setEditing(c)}>
                        <Pencil />
                      </Button>
                      <DeleteCategory category={c} />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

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
                  "size-7 ring-offset-2 ring-offset-background",
                  color === s && "ring-2 ring-foreground",
                )}
                style={{ background: s }}
              />
            ))}
          </div>
        </div>
        {state?.error && <Notice tone="critical">{state.error}</Notice>}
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
        <Button variant="ghost" size="icon-sm" aria-label={`Delete ${category.name}`} disabled={pending} className="hover:text-destructive">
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
