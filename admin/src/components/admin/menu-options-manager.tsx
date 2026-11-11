"use client";

import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import { ArrowDown, ArrowUp, Loader2, Pencil, Plus, Trash2 } from "lucide-react";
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
import { birrDelta } from "@eset/core/menu-format";
import type { OptionGroupRow } from "@/lib/data/menu";
import { deleteOptionGroup, moveOptionGroup, saveOptionGroup } from "@/server/menu-actions";
import { EmptyState, Notice, StatusBadge } from "./kit";
import { RowsField, useKeepSubmit } from "./menu-fields";

/** Café → Option groups: reusable choices ("Milk", "Extra shot") that items point to. */
export function OptionGroupsManager({ groups, canManage }: { groups: OptionGroupRow[]; canManage: boolean }) {
  const [editing, setEditing] = useState<OptionGroupRow | "new" | null>(null);
  return (
    <div className="space-y-5">
      {canManage ? (
        <div className="flex justify-end">
          <Button size="sm" onClick={() => setEditing("new")}>
            <Plus /> New option group
          </Button>
        </div>
      ) : (
        <Notice>You can look at the option groups. To change them, you need the “Manage the café menu” permission.</Notice>
      )}

      {groups.length === 0 ? (
        <EmptyState title="No option groups yet">
          {canManage ? "Make one for each choice guests can ask for, such as “Milk” (whole, oat +20 Br) or “Extra shot” (+15 Br). Then attach it to items in the item editor." : "Nobody has added one yet."}
        </EmptyState>
      ) : (
        <div className="overflow-x-auto border bg-card">
          <table className="admin-table">
            <thead>
              <tr>
                <th className="ps-4">Group</th>
                <th>Choices</th>
                <th className="w-32">Rule</th>
                <th className="w-24">Used by</th>
                {canManage && <th className="w-36" />}
              </tr>
            </thead>
            <tbody>
              {groups.map((g, k) => (
                <GroupRow key={g.id} group={g} first={k === 0} last={k === groups.length - 1} canManage={canManage} onEdit={() => setEditing(g)} />
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Dialog open={editing !== null} onOpenChange={(o) => !o && setEditing(null)}>
        {editing && <GroupForm key={editing === "new" ? "new" : editing.id} group={editing === "new" ? null : editing} onDone={() => setEditing(null)} />}
      </Dialog>
    </div>
  );
}

const rule = (g: Pick<OptionGroupRow, "required" | "min" | "max">) =>
  g.required ? (g.min === g.max ? `Required · choose ${g.max}` : `Required · ${g.min}–${g.max}`) : g.max === 1 ? "Optional · one" : `Optional · up to ${g.max}`;

function GroupRow({ group: g, first, last, canManage, onEdit }: { group: OptionGroupRow; first: boolean; last: boolean; canManage: boolean; onEdit: () => void }) {
  const [pending, start] = useTransition();
  const move = (dir: -1 | 1) => start(async () => void (await moveOptionGroup(g.id, dir)));
  return (
    <tr>
      <td className="ps-4">
        <p className="font-medium">{g.name}</p>
        {g.nameAm && (
          <p lang="am" className="text-xs text-muted-foreground">
            {g.nameAm}
          </p>
        )}
      </td>
      <td className="text-xs">
        {g.choices.map((c) => (
          <span key={c.label} className="me-1.5 mb-1 inline-block border px-1.5 py-px">
            {c.label}
            {c.priceDelta ? <span className="ms-1 text-muted-foreground tabular-nums">{birrDelta(c.priceDelta)}</span> : null}
          </span>
        ))}
      </td>
      <td>
        <StatusBadge tone={g.required ? "info" : "neutral"}>{rule(g)}</StatusBadge>
      </td>
      <td className="text-xs text-muted-foreground tabular-nums">
        {g.usedBy} item{g.usedBy === 1 ? "" : "s"}
      </td>
      {canManage && (
        <td>
          <div className="-my-1 flex justify-end gap-0.5">
            <Button variant="ghost" size="icon-sm" aria-label={`Move ${g.name} up`} disabled={first || pending} onClick={() => move(-1)}>
              <ArrowUp />
            </Button>
            <Button variant="ghost" size="icon-sm" aria-label={`Move ${g.name} down`} disabled={last || pending} onClick={() => move(1)}>
              <ArrowDown />
            </Button>
            <Button variant="ghost" size="icon-sm" aria-label={`Edit ${g.name}`} onClick={onEdit}>
              <Pencil />
            </Button>
            <DeleteGroup group={g} />
          </div>
        </td>
      )}
    </tr>
  );
}

function GroupForm({ group, onDone }: { group: OptionGroupRow | null; onDone: () => void }) {
  const [state, action, pending] = useActionState(saveOptionGroup, undefined);
  const submit = useKeepSubmit(action);
  const [required, setRequired] = useState(group?.required ?? false);
  const [count, setCount] = useState(group?.choices.length || 1);
  const handled = useRef<typeof state>(undefined);
  useEffect(() => {
    if (!state?.ok || handled.current === state) return;
    handled.current = state;
    toast.success(group ? "Option group updated" : "Option group added");
    onDone();
  }, [state, group, onDone]);
  const choices = (group?.choices ?? []).map((c) => ({ label: c.label, labelAm: c.labelAm ?? "", priceDelta: c.priceDelta ? String(c.priceDelta) : "" }));
  return (
    <DialogContent className="max-h-[94dvh] overflow-y-auto sm:max-w-2xl">
      <form onSubmit={submit} className="space-y-5">
        <DialogHeader>
          <DialogTitle>{group ? `Edit ${group.name}` : "New option group"}</DialogTitle>
          <DialogDescription>Guests see the choices and their prices when they open an item. The menu only shows them; there is no ordering.</DialogDescription>
        </DialogHeader>
        {group && <input type="hidden" name="id" value={group.id} />}
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="og-name">Name (English)</Label>
            <Input id="og-name" name="name" defaultValue={group?.name} maxLength={80} required autoFocus placeholder="Milk" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="og-am">Name (Amharic)</Label>
            <Input id="og-am" name="nameAm" lang="am" defaultValue={group?.nameAm ?? ""} maxLength={80} placeholder="ወተት" />
          </div>
        </div>
        <RowsField
          name="choices"
          label="Choices"
          hint="Price change in Birr: 20 shows as “+20 Br”. Leave empty or 0 when it costs nothing extra."
          columns={[
            { key: "label", label: "Choice (English)", placeholder: "Oat milk" },
            { key: "labelAm", label: "Choice (Amharic)", lang: "am", placeholder: "የአጃ ወተት" },
            { key: "priceDelta", label: "Price change (Br)", inputMode: "decimal", placeholder: "20", className: "w-32" },
          ]}
          value={choices}
          max={20}
          addLabel="Add a choice"
          onChange={(rows) => setCount(Math.max(1, rows.filter((r) => r.label.trim()).length))}
        />
        <div className="grid gap-4 border-t pt-4 sm:grid-cols-[1fr_auto_auto] sm:items-end">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-[13px] font-medium">Guests must choose</p>
              <p className="mt-0.5 text-xs text-muted-foreground">Shown as “Required”, like milk for a latte.</p>
            </div>
            <Switch checked={required} onCheckedChange={setRequired} aria-label="Guests must choose" />
            <input type="hidden" name="required" value={required ? "true" : "false"} />
          </div>
          {required && (
            <div className="space-y-1">
              <Label htmlFor="og-min">At least</Label>
              <Input id="og-min" name="min" type="number" min={1} max={count} defaultValue={group?.required ? group.min : 1} className="w-24" />
            </div>
          )}
          <div className="space-y-1">
            <Label htmlFor="og-max">At most</Label>
            <Input id="og-max" name="max" type="number" min={1} max={count} defaultValue={group?.max ?? 1} className="w-24" />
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

function DeleteGroup({ group }: { group: OptionGroupRow }) {
  const [pending, start] = useTransition();
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant="ghost" size="icon-sm" aria-label={`Delete ${group.name}`} disabled={pending} className="hover:text-destructive">
          <Trash2 />
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete “{group.name}”?</AlertDialogTitle>
          <AlertDialogDescription>
            {group.usedBy ? `It is removed from the ${group.usedBy} item${group.usedBy === 1 ? "" : "s"} that use it. ` : ""}This can’t be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            onClick={() =>
              start(async () => {
                await deleteOptionGroup(group.id);
                toast.success("Option group deleted");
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
