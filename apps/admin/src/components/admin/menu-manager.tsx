"use client";

import { useActionState, useEffect, useMemo, useState, useTransition } from "react";
import { ArrowDown, ArrowUp, EyeOff, Loader2, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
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
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import type { MenuItem } from "@eset/shared/types/menu";
import { MENU_TAGS, priceText } from "@eset/shared/menu-format";
import type { MenuSectionWithItems } from "@/lib/data/menu";
import { cn } from "@/lib/utils";
import { deleteMenuItem, deleteMenuSection, moveMenuEntry, saveMenuItem, saveMenuSection, setMenuItemFlag } from "@/server/menu-actions";
import { Thumb } from "./content-bits";
import { ImagesField, SwitchField } from "./form-kit";
import { EmptyState, Notice, StatusBadge } from "./kit";

type Section = MenuSectionWithItems;

type Editing = { kind: "section"; section: Section | null } | { kind: "item"; item: MenuItem | null; sectionId: string } | null;

export function MenuManager({ menu, canManage, uploads }: { menu: Section[]; canManage: boolean; uploads: boolean }) {
  const [editing, setEditing] = useState<Editing>(null);
  const [q, setQ] = useState("");
  const [onlySoldOut, setOnlySoldOut] = useState(false);
  const query = q.trim().toLowerCase();

  const shown = useMemo(
    () =>
      menu.map((s) => ({
        ...s,
        items: s.items.filter(
          (i) =>
            (!onlySoldOut || !i.available) &&
            (!query || [i.name, i.nameAm, i.description, i.descriptionAm].some((t) => t?.toLowerCase().includes(query))),
        ),
      })),
    [menu, query, onlySoldOut],
  );
  const filtering = !!query || onlySoldOut;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative w-full max-w-xs">
          <Search className="pointer-events-none absolute start-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Find an item" className="ps-8" aria-label="Find an item" />
        </div>
        <label className="flex items-center gap-2 text-sm">
          <Switch checked={onlySoldOut} onCheckedChange={setOnlySoldOut} size="sm" />
          Only sold out
        </label>
        {canManage && (
          <Button size="sm" className="ms-auto" onClick={() => setEditing({ kind: "section", section: null })}>
            <Plus /> New section
          </Button>
        )}
      </div>

      {!canManage && <Notice>You can look at the menu. To change it, you need the “Manage the café menu” permission.</Notice>}

      {menu.length === 0 ? (
        <EmptyState title="No menu yet">
          {canManage ? "Start with a section such as “Hot drinks” or “Breakfast”, then add items to it." : "Nobody has added the menu yet."}
        </EmptyState>
      ) : (
        shown.map((s, si) =>
          filtering && s.items.length === 0 ? null : (
            <SectionBlock
              key={s.id}
              section={s}
              total={menu.find((m) => m.id === s.id)!.items.length}
              first={si === 0}
              last={si === shown.length - 1}
              canManage={canManage && !filtering}
              canEdit={canManage}
              onEdit={() => setEditing({ kind: "section", section: s })}
              onAdd={() => setEditing({ kind: "item", item: null, sectionId: s.id })}
              onEditItem={(item) => setEditing({ kind: "item", item, sectionId: s.id })}
            />
          ),
        )
      )}

      <Dialog open={editing !== null} onOpenChange={(o) => !o && setEditing(null)}>
        {editing?.kind === "section" && <SectionForm key={editing.section?.id ?? "new"} section={editing.section} onDone={() => setEditing(null)} />}
        {editing?.kind === "item" && (
          <ItemForm key={editing.item?.id ?? "new"} item={editing.item} sectionId={editing.sectionId} sections={menu} uploads={uploads} onDone={() => setEditing(null)} />
        )}
      </Dialog>
    </div>
  );
}

function SectionBlock({
  section: s,
  total,
  first,
  last,
  canManage,
  canEdit,
  onEdit,
  onAdd,
  onEditItem,
}: {
  section: Section;
  total: number;
  first: boolean;
  last: boolean;
  canManage: boolean;
  canEdit: boolean;
  onEdit: () => void;
  onAdd: () => void;
  onEditItem: (i: MenuItem) => void;
}) {
  const [pending, start] = useTransition();
  const move = (dir: -1 | 1) => start(async () => void (await moveMenuEntry("section", s.id, dir)));
  return (
    <section className="border bg-card" aria-labelledby={`menu-s-${s.id}`}>
      <header className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b px-4 py-3">
        <div className="min-w-0">
          <h2 id={`menu-s-${s.id}`} className="flex flex-wrap items-baseline gap-x-2 text-base font-semibold">
            {s.name}
            {s.nameAm && (
              <span lang="am" className="font-normal text-muted-foreground">
                {s.nameAm}
              </span>
            )}
            {!s.visible && (
              <StatusBadge tone="neutral">
                <EyeOff className="size-3" /> Hidden
              </StatusBadge>
            )}
          </h2>
          {s.note && <p className="text-xs text-muted-foreground">{s.note}</p>}
        </div>
        <span className="text-xs text-muted-foreground tabular-nums">
          {total} {total === 1 ? "item" : "items"}
        </span>
        {canEdit && (
          <div className="ms-auto flex items-center gap-0.5">
            {canManage && (
              <>
                <Button variant="ghost" size="icon-sm" aria-label={`Move ${s.name} up`} disabled={first || pending} onClick={() => move(-1)}>
                  <ArrowUp />
                </Button>
                <Button variant="ghost" size="icon-sm" aria-label={`Move ${s.name} down`} disabled={last || pending} onClick={() => move(1)}>
                  <ArrowDown />
                </Button>
              </>
            )}
            <Button variant="ghost" size="icon-sm" aria-label={`Edit ${s.name}`} onClick={onEdit}>
              <Pencil />
            </Button>
            <DeleteSection section={s} />
            <Button size="sm" variant="outline" className="ms-2" onClick={onAdd}>
              <Plus /> Add item
            </Button>
          </div>
        )}
      </header>

      {s.items.length === 0 ? (
        <p className="px-4 py-6 text-sm text-muted-foreground">{total ? "No items match." : "No items in this section yet."}</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Item</th>
                <th className="w-56">Price</th>
                <th className="w-28">Available</th>
                <th className="w-28">On menu</th>
                {canEdit && <th className="w-32" />}
              </tr>
            </thead>
            <tbody>
              {s.items.map((i, k) => (
                <ItemRow
                  // remount when the server's values change, so the optimistic switches start fresh
                  key={`${i.id}:${i.available}:${i.visible}`}
                  item={i}
                  first={k === 0}
                  last={k === s.items.length - 1}
                  canManage={canManage}
                  canEdit={canEdit}
                  onEdit={() => onEditItem(i)}
                />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function ItemRow({ item: i, first, last, canManage, canEdit, onEdit }: { item: MenuItem; first: boolean; last: boolean; canManage: boolean; canEdit: boolean; onEdit: () => void }) {
  const [pending, start] = useTransition();
  // optimistic switches: flip at once, roll back if the server says no
  const [available, setAvailable] = useState(i.available);
  const [visible, setVisible] = useState(i.visible);

  const flag = (f: "available" | "visible", on: boolean) => {
    (f === "available" ? setAvailable : setVisible)(on);
    start(async () => {
      const r = await setMenuItemFlag(i.id, f, on).catch(() => ({ ok: false }));
      if (!r.ok) {
        (f === "available" ? setAvailable : setVisible)(!on);
        toast.error("Couldn’t save that. Try again.");
      } else toast.success(f === "available" ? (on ? `${i.name} is available again` : `${i.name} marked sold out`) : on ? `${i.name} is on the menu` : `${i.name} hidden from guests`);
    });
  };
  const move = (dir: -1 | 1) => start(async () => void (await moveMenuEntry("item", i.id, dir)));

  return (
    <tr className={cn(!visible && "opacity-60")}>
      <td>
        <div className="flex items-center gap-3">
          <Thumb src={i.photo} className="size-11" />
          <div className="min-w-0">
            <p className="font-medium">
              {i.name}
              {i.nameAm && (
                <span lang="am" className="ms-2 font-normal text-muted-foreground">
                  {i.nameAm}
                </span>
              )}
            </p>
            {i.description && <p className="line-clamp-1 max-w-md text-xs text-muted-foreground">{i.description}</p>}
            {i.tags.length > 0 && (
              <p className="mt-1 flex flex-wrap gap-1">
                {i.tags.map((t) => (
                  <span key={t} className="border px-1.5 py-px text-[11px] text-muted-foreground">
                    {MENU_TAGS.find((m) => m.key === t)?.label ?? t}
                  </span>
                ))}
              </p>
            )}
          </div>
        </div>
      </td>
      <td className="whitespace-nowrap tabular-nums">{priceText(i)}</td>
      <td>
        <label className="flex items-center gap-2 text-xs">
          <Switch checked={available} onCheckedChange={(v) => flag("available", v)} disabled={!canEdit} size="sm" aria-label={`${i.name} available`} />
          <span className={cn(!available && "font-semibold text-destructive")}>{available ? "Yes" : "Sold out"}</span>
        </label>
      </td>
      <td>
        <label className="flex items-center gap-2 text-xs">
          <Switch checked={visible} onCheckedChange={(v) => flag("visible", v)} disabled={!canEdit} size="sm" aria-label={`${i.name} on the guest menu`} />
          {visible ? "Shown" : "Hidden"}
        </label>
      </td>
      {canEdit && (
        <td>
          <div className="-my-1 flex justify-end gap-0.5">
            {canManage && (
              <>
                <Button variant="ghost" size="icon-sm" aria-label={`Move ${i.name} up`} disabled={first || pending} onClick={() => move(-1)}>
                  <ArrowUp />
                </Button>
                <Button variant="ghost" size="icon-sm" aria-label={`Move ${i.name} down`} disabled={last || pending} onClick={() => move(1)}>
                  <ArrowDown />
                </Button>
              </>
            )}
            <Button variant="ghost" size="icon-sm" aria-label={`Edit ${i.name}`} onClick={onEdit}>
              <Pencil />
            </Button>
            <DeleteItem item={i} />
          </div>
        </td>
      )}
    </tr>
  );
}

function useDone(state: { ok?: boolean } | undefined, msg: string, onDone: () => void) {
  useEffect(() => {
    if (state?.ok) {
      toast.success(msg);
      onDone();
    }
  }, [state, msg, onDone]);
}

function SectionForm({ section, onDone }: { section: Section | null; onDone: () => void }) {
  const [state, action, pending] = useActionState(saveMenuSection, undefined);
  useDone(state, section ? "Section updated" : "Section added", onDone);
  return (
    <DialogContent className="sm:max-w-md">
      <form action={action} className="space-y-5">
        <DialogHeader>
          <DialogTitle>{section ? "Edit section" : "New section"}</DialogTitle>
          <DialogDescription>A heading on the menu, such as “Hot drinks” or “Breakfast”.</DialogDescription>
        </DialogHeader>
        {section && <input type="hidden" name="id" value={section.id} />}
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="ms-name">Name (English)</Label>
            <Input id="ms-name" name="name" defaultValue={section?.name} maxLength={80} required autoFocus placeholder="Hot drinks" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="ms-am">Name (Amharic)</Label>
            <Input id="ms-am" name="nameAm" lang="am" defaultValue={section?.nameAm ?? ""} maxLength={80} placeholder="ትኩስ መጠጦች" />
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="ms-note">Note (optional)</Label>
          <Input id="ms-note" name="note" defaultValue={section?.note ?? ""} maxLength={200} placeholder="Served 7:00–11:00" />
        </div>
        <SwitchField name="visible" label="Show on the guest menu" defaultChecked={section?.visible ?? true} />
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

function ItemForm({ item, sectionId, sections, uploads, onDone }: { item: MenuItem | null; sectionId: string; sections: Section[]; uploads: boolean; onDone: () => void }) {
  const [state, action, pending] = useActionState(saveMenuItem, undefined);
  useDone(state, item ? "Item updated" : "Item added", onDone);
  const variants = item?.variants.map((v) => `${v.label} = ${v.price}`).join("\n") ?? "";
  return (
    <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-2xl">
      <form action={action} className="space-y-5">
        <DialogHeader>
          <DialogTitle>{item ? `Edit ${item.name}` : "New item"}</DialogTitle>
          <DialogDescription>Changes show on the guest menu as soon as you save.</DialogDescription>
        </DialogHeader>
        {item && <input type="hidden" name="id" value={item.id} />}

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="mi-name">Name (English)</Label>
            <Input id="mi-name" name="name" defaultValue={item?.name} maxLength={120} required autoFocus placeholder="Macchiato" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="mi-am">Name (Amharic)</Label>
            <Input id="mi-am" name="nameAm" lang="am" defaultValue={item?.nameAm ?? ""} maxLength={120} placeholder="ማኪያቶ" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="mi-desc">Description (English)</Label>
            <Textarea id="mi-desc" name="description" defaultValue={item?.description ?? ""} maxLength={400} rows={3} placeholder="Espresso with a little steamed milk" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="mi-desc-am">Description (Amharic)</Label>
            <Textarea id="mi-desc-am" name="descriptionAm" lang="am" defaultValue={item?.descriptionAm ?? ""} maxLength={400} rows={3} />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="mi-section">Section</Label>
            <select id="mi-section" name="sectionId" defaultValue={item?.sectionId ?? sectionId} className="h-9 w-full border bg-background px-2 text-sm">
              {sections.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="mi-price">Price (Birr)</Label>
            <Input id="mi-price" name="price" inputMode="decimal" defaultValue={item?.price ?? ""} placeholder="85" />
            <p className="text-xs text-muted-foreground">Leave empty if the item has sizes below.</p>
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="mi-var">Sizes or options (optional)</Label>
          <Textarea id="mi-var" name="variants" defaultValue={variants} rows={3} placeholder={"Small = 60\nLarge = 80"} className="font-mono text-sm" />
          <p className="text-xs text-muted-foreground">One per line: name = price. Each shows with its own price.</p>
        </div>

        <fieldset className="space-y-2">
          <legend className="text-sm font-medium">Labels</legend>
          <div className="flex flex-wrap gap-x-5 gap-y-2">
            {MENU_TAGS.map((t) => (
              <label key={t.key} className="flex items-center gap-2 text-sm">
                <input type="checkbox" name="tags" value={t.key} defaultChecked={item?.tags.includes(t.key)} className="size-4 accent-primary" />
                {t.label}
              </label>
            ))}
          </div>
        </fieldset>

        <ImagesField name="photo" label="Photo (optional)" value={item?.photo ? [item.photo] : []} max={1} uploads={uploads} />

        <div className="grid gap-4 border-t pt-4 sm:grid-cols-2">
          <SwitchField name="available" label="Available" hint="Off = sold out (still listed, marked unavailable)" defaultChecked={item?.available ?? true} />
          <SwitchField name="visible" label="Show on the guest menu" hint="Off = hidden from guests" defaultChecked={item?.visible ?? true} />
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

function Confirm({ label, title, body, onConfirm }: { label: string; title: string; body: string; onConfirm: () => Promise<unknown> }) {
  const [pending, start] = useTransition();
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant="ghost" size="icon-sm" aria-label={label} disabled={pending} className="hover:text-destructive">
          <Trash2 />
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{body}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction variant="destructive" onClick={() => start(async () => void (await onConfirm()))}>
            Delete
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

function DeleteSection({ section }: { section: Section }) {
  const n = section.items.length;
  return (
    <Confirm
      label={`Delete ${section.name}`}
      title={`Delete “${section.name}”?`}
      body={n ? `Its ${n} item${n === 1 ? "" : "s"} will be deleted too. This can’t be undone.` : "The section is empty."}
      onConfirm={async () => {
        await deleteMenuSection(section.id);
        toast.success("Section deleted");
      }}
    />
  );
}

function DeleteItem({ item }: { item: MenuItem }) {
  return (
    <Confirm
      label={`Delete ${item.name}`}
      title={`Delete “${item.name}”?`}
      body="It disappears from the guest menu. To take it off for a while, switch “On menu” off instead."
      onConfirm={async () => {
        await deleteMenuItem(item.id);
        toast.success("Item deleted");
      }}
    />
  );
}
