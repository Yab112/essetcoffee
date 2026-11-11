"use client";

import { useActionState, useEffect, useMemo, useRef, useState, useTransition } from "react";
import { ArrowDown, ArrowUp, CalendarRange, Clock, Copy, EyeOff, Loader2, Pencil, Percent, Plus, Search, Star, Trash2, X } from "lucide-react";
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
} from "@eset/ui/alert-dialog";
import { Button } from "@eset/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@eset/ui/dialog";
import { Input } from "@eset/ui/input";
import { Label } from "@eset/ui/label";
import { Switch } from "@eset/ui/switch";
import type { MenuItem } from "@eset/core/types/menu";
import { birr, itemPhotos, MENU_TAGS, priceText } from "@eset/core/menu-format";
import { hoursText } from "@eset/core/menu-time";
import type { MenuSectionWithItems, OptionGroupRow } from "@/lib/data/menu";
import { cn } from "@eset/ui/utils";
import { deleteMenuItem, deleteMenuSection, duplicateMenuItem, moveMenuEntry, saveMenuSection, setMenuItemFlag } from "@/server/menu-actions";
import { Thumb } from "./content-bits";
import { ImagesField, SwitchField } from "./form-kit";
import { EmptyState, Notice, StatusBadge } from "./kit";
import { PriceChangeDialog } from "./menu-bulk";
import { HoursField, useKeepSubmit } from "./menu-fields";
import { ItemEditor, type MenuOrigin } from "./menu-item-editor";

type Section = MenuSectionWithItems;

type Editing = { kind: "section"; section: Section | null } | { kind: "item"; item: MenuItem | null; sectionId: string } | null;

export function MenuManager({
  menu,
  groups,
  origins,
  canManage,
  canStock,
  uploads,
}: {
  menu: Section[];
  groups: OptionGroupRow[];
  origins: MenuOrigin[];
  canManage: boolean;
  /** May switch items sold out (menu.stock or menu.manage). */
  canStock: boolean;
  uploads: boolean;
}) {
  const [editing, setEditing] = useState<Editing>(null);
  const [q, setQ] = useState("");
  const [onlySoldOut, setOnlySoldOut] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [pricing, setPricing] = useState(false);
  const query = q.trim().toLowerCase();

  // drop selections of items that no longer exist
  const allIds = useMemo(() => new Set(menu.flatMap((s) => s.items.map((i) => i.id))), [menu]);
  const picked = selected.filter((id) => allIds.has(id));

  const shown = useMemo(
    () =>
      menu.map((s) => ({
        ...s,
        items: s.items.filter(
          (i) =>
            (!onlySoldOut || !i.available) &&
            (!query || [i.name, i.nameAm, i.description, i.descriptionAm, i.code].some((t) => t?.toLowerCase().includes(query))),
        ),
      })),
    [menu, query, onlySoldOut],
  );
  const filtering = !!query || onlySoldOut;
  const toggle = (id: string, on: boolean) => setSelected((p) => (on ? [...new Set([...p, id])] : p.filter((x) => x !== id)));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative w-full max-w-xs">
          <Search className="pointer-events-none absolute start-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Find an item or code" className="ps-8" aria-label="Find an item" />
        </div>
        <label className="flex items-center gap-2 text-sm">
          <Switch checked={onlySoldOut} onCheckedChange={setOnlySoldOut} size="sm" />
          Only sold out
        </label>
        {canManage && (
          <div className="ms-auto flex flex-wrap gap-2">
            <Button size="sm" variant="outline" onClick={() => setPricing(true)} disabled={!allIds.size}>
              <Percent /> Change prices
            </Button>
            <Button size="sm" onClick={() => setEditing({ kind: "section", section: null })}>
              <Plus /> New section
            </Button>
          </div>
        )}
      </div>

      {canManage && picked.length > 0 && (
        <div className="sticky top-12 z-10 flex flex-wrap items-center gap-3 border bg-card px-3 py-2 text-sm shadow-sm">
          <span className="font-medium tabular-nums">{picked.length} selected</span>
          <Button size="sm" variant="outline" onClick={() => setPricing(true)}>
            <Percent /> Change their prices
          </Button>
          <Button size="sm" variant="ghost" onClick={() => setSelected([])}>
            <X /> Clear
          </Button>
        </div>
      )}

      {!canManage && (
        <Notice>
          You can look at the menu{canStock ? " and switch items sold out" : ""}. To change anything else, you need the “Manage the café menu” permission.
        </Notice>
      )}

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
              canMove={canManage && !filtering}
              canManage={canManage}
              canStock={canStock}
              selected={picked}
              onSelect={toggle}
              onEdit={() => setEditing({ kind: "section", section: s })}
              onAdd={() => setEditing({ kind: "item", item: null, sectionId: s.id })}
              onEditItem={(item) => setEditing({ kind: "item", item, sectionId: s.id })}
            />
          ),
        )
      )}

      <Dialog open={editing !== null} onOpenChange={(o) => !o && setEditing(null)}>
        {editing?.kind === "section" && <SectionForm key={editing.section?.id ?? "new"} section={editing.section} uploads={uploads} onDone={() => setEditing(null)} />}
        {editing?.kind === "item" && (
          <ItemEditor
            key={editing.item?.id ?? "new"}
            item={editing.item}
            sectionId={editing.sectionId}
            sections={menu}
            groups={groups}
            origins={origins}
            uploads={uploads}
            onDone={() => setEditing(null)}
          />
        )}
      </Dialog>

      {canManage && <PriceChangeDialog key={pricing ? "open" : "closed"} open={pricing} onOpenChange={setPricing} sections={menu} selected={picked} onDone={() => setSelected([])} />}
    </div>
  );
}

function SectionBlock({
  section: s,
  total,
  first,
  last,
  canMove,
  canManage,
  canStock,
  selected,
  onSelect,
  onEdit,
  onAdd,
  onEditItem,
}: {
  section: Section;
  total: number;
  first: boolean;
  last: boolean;
  canMove: boolean;
  canManage: boolean;
  canStock: boolean;
  selected: string[];
  onSelect: (id: string, on: boolean) => void;
  onEdit: () => void;
  onAdd: () => void;
  onEditItem: (i: MenuItem) => void;
}) {
  const [pending, start] = useTransition();
  const move = (dir: -1 | 1) => start(async () => void (await moveMenuEntry("section", s.id, dir)));
  const allPicked = s.items.length > 0 && s.items.every((i) => selected.includes(i.id));
  return (
    <section className="border bg-card" aria-labelledby={`menu-s-${s.id}`}>
      <header className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b px-4 py-3">
        {s.photo && <Thumb src={s.photo} className="size-10" />}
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
            {s.hours && (
              <StatusBadge tone="info">
                <Clock className="size-3" /> {hoursText(s.hours)}
              </StatusBadge>
            )}
          </h2>
          {s.note && <p className="text-xs text-muted-foreground">{s.note}</p>}
        </div>
        <span className="text-xs text-muted-foreground tabular-nums">
          {total} {total === 1 ? "item" : "items"}
        </span>
        {canManage && (
          <div className="ms-auto flex items-center gap-0.5">
            {canMove && (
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
                {canManage && (
                  <th className="w-10 ps-4">
                    <input
                      type="checkbox"
                      checked={allPicked}
                      onChange={(e) => s.items.forEach((i) => onSelect(i.id, e.target.checked))}
                      aria-label={`Select every item in ${s.name}`}
                      className="size-4 accent-primary"
                    />
                  </th>
                )}
                <th className={cn(!canManage && "ps-4")}>Item</th>
                <th className="w-56">Price</th>
                <th className="w-28">Available</th>
                <th className="w-28">On menu</th>
                {canManage && <th className="w-40" />}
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
                  canMove={canMove}
                  canManage={canManage}
                  canStock={canStock}
                  picked={selected.includes(i.id)}
                  onPick={(on) => onSelect(i.id, on)}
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

function ItemRow({
  item: i,
  first,
  last,
  canMove,
  canManage,
  canStock,
  picked,
  onPick,
  onEdit,
}: {
  item: MenuItem;
  first: boolean;
  last: boolean;
  canMove: boolean;
  canManage: boolean;
  canStock: boolean;
  picked: boolean;
  onPick: (on: boolean) => void;
  onEdit: () => void;
}) {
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
  const duplicate = () =>
    start(async () => {
      const r = await duplicateMenuItem(i.id).catch((e: Error) => ({ error: e.message }));
      if (r?.error) toast.error(r.error);
      else toast.success(`Copied ${i.name}. The copy is hidden from guests until you switch it on.`);
    });
  const labels = i.tags.filter((t) => t !== "spicy");

  return (
    <tr className={cn(!visible && "opacity-60")}>
      {canManage && (
        <td className="ps-4">
          <input type="checkbox" checked={picked} onChange={(e) => onPick(e.target.checked)} aria-label={`Select ${i.name}`} className="size-4 accent-primary" />
        </td>
      )}
      <td className={cn(!canManage && "ps-4")}>
        <div className="flex items-center gap-3">
          <Thumb src={itemPhotos(i)[0]} className="size-11" />
          <div className="min-w-0">
            <p className="font-medium">
              {i.featured && <Star aria-label="Featured" className="me-1 inline size-3.5 fill-amber-400 text-amber-500" />}
              {i.name}
              {i.nameAm && (
                <span lang="am" className="ms-2 font-normal text-muted-foreground">
                  {i.nameAm}
                </span>
              )}
              {i.code && <span className="ms-2 font-mono text-[11px] text-muted-foreground">{i.code}</span>}
            </p>
            {i.description && <p className="line-clamp-1 max-w-md text-xs text-muted-foreground">{i.description}</p>}
            {(labels.length > 0 || i.hours || i.availableFrom || i.availableTo) && (
              <p className="mt-1 flex flex-wrap gap-1">
                {labels.map((t) => (
                  <span key={t} className="border px-1.5 py-px text-[11px] text-muted-foreground">
                    {MENU_TAGS.find((m) => m.key === t)?.label ?? t}
                  </span>
                ))}
                {i.hours && (
                  <span className="inline-flex items-center gap-1 border px-1.5 py-px text-[11px] text-muted-foreground">
                    <Clock className="size-3" /> {hoursText(i.hours)}
                  </span>
                )}
                {(i.availableFrom || i.availableTo) && (
                  <span className="inline-flex items-center gap-1 border px-1.5 py-px text-[11px] text-muted-foreground">
                    <CalendarRange className="size-3" /> {i.availableFrom ?? "…"} → {i.availableTo ?? "…"}
                  </span>
                )}
              </p>
            )}
          </div>
        </div>
      </td>
      <td className="whitespace-nowrap tabular-nums">
        {priceText(i)}
        {i.promoPrice != null && (
          <span className="mt-0.5 block text-[11px] text-emerald-700 dark:text-emerald-300">
            Offer {birr(i.promoPrice)}
            {i.promoTo ? ` until ${i.promoTo}` : ""}
          </span>
        )}
      </td>
      <td>
        <label className="flex items-center gap-2 text-xs">
          <Switch checked={available} onCheckedChange={(v) => flag("available", v)} disabled={!canStock} size="sm" aria-label={`${i.name} available`} />
          <span className={cn(!available && "font-semibold text-destructive")}>{available ? "Yes" : "Sold out"}</span>
        </label>
      </td>
      <td>
        <label className="flex items-center gap-2 text-xs">
          <Switch checked={visible} onCheckedChange={(v) => flag("visible", v)} disabled={!canManage} size="sm" aria-label={`${i.name} on the guest menu`} />
          {visible ? "Shown" : "Hidden"}
        </label>
      </td>
      {canManage && (
        <td>
          <div className="-my-1 flex justify-end gap-0.5">
            {canMove && (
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
            <Button variant="ghost" size="icon-sm" aria-label={`Duplicate ${i.name}`} title="Duplicate" disabled={pending} onClick={duplicate}>
              <Copy />
            </Button>
            <DeleteItem item={i} />
          </div>
        </td>
      )}
    </tr>
  );
}

function SectionForm({ section, uploads, onDone }: { section: Section | null; uploads: boolean; onDone: () => void }) {
  const [state, action, pending] = useActionState(saveMenuSection, undefined);
  const submit = useKeepSubmit(action);
  const handled = useRef<typeof state>(undefined);
  useEffect(() => {
    if (!state?.ok || handled.current === state) return;
    handled.current = state;
    toast.success(section ? "Section updated" : "Section added");
    onDone();
  }, [state, section, onDone]);
  return (
    <DialogContent className="max-h-[94dvh] overflow-y-auto sm:max-w-xl">
      <form onSubmit={submit} className="space-y-5">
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
          <div className="space-y-2">
            <Label htmlFor="ms-note">Note (English, optional)</Label>
            <Input id="ms-note" name="note" defaultValue={section?.note ?? ""} maxLength={200} placeholder="All drinks can be made with oat milk" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="ms-note-am">Note (Amharic, optional)</Label>
            <Input id="ms-note-am" name="noteAm" lang="am" defaultValue={section?.noteAm ?? ""} maxLength={200} />
          </div>
        </div>
        <ImagesField name="photo" label="Cover photo (optional)" value={section?.photo ? [section.photo] : []} max={1} uploads={uploads} />
        <HoursField value={section?.hours} label="Served at certain times only" hint="Guests see “Served 7:00–11:00”. Outside those hours the section is dimmed." />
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
