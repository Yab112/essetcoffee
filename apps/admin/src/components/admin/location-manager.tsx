"use client";

import { useActionState, useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { ArrowDown, ArrowUp, Loader2, Pencil, Plus, QrCode, Trash2 } from "lucide-react";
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
import { feedbackQuery } from "@eset/shared/filters";
import { tableName } from "@eset/shared/locations";
import type { AreaWithTables, BranchWithAreas, TableWithCount } from "@/lib/data/locations";
import { siteUrl } from "@/lib/site-url";
import { cn } from "@/lib/utils";
import { deleteLocation, moveLocation, saveArea, saveBranch, saveTable, setLocationActive } from "@/server/location-actions";
import { SwitchField } from "./form-kit";
import { EmptyState, Notice, StatusBadge } from "./kit";

type Editing =
  | { kind: "branch"; branch: BranchWithAreas | null }
  | { kind: "area"; area: AreaWithTables | null; branchId: string }
  | { kind: "table"; table: TableWithCount | null; areaId: string }
  | null;

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const keeps = (n: number) => (n === 1 ? "1 response keeps" : `${n} responses keep`);
const qrHref = (key: "branch" | "area" | "table", id: string) => `/admin/feedback/locations/qr?${key}=${id}`;
const responsesHref = (f: { branch?: string; area?: string; table?: string }) => `/admin/feedback?${feedbackQuery(f)}`;

export function LocationManager({ branches, canManage }: { branches: BranchWithAreas[]; canManage: boolean }) {
  const [editing, setEditing] = useState<Editing>(null);
  const close = () => setEditing(null);

  return (
    <div className="space-y-6">
      {!canManage && <Notice>You can look at the locations and print their QR codes. To change them, you need the “Manage guest feedback” permission.</Notice>}

      {canManage && (
        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" onClick={() => setEditing({ kind: "branch", branch: null })}>
            <Plus /> New branch
          </Button>
        </div>
      )}

      {branches.length === 0 ? (
        <EmptyState title="No locations yet">
          {canManage
            ? "Add a branch, then its rooms or areas, then the tables in each room. Every table gets its own QR code."
            : "Nobody has added a branch yet."}
        </EmptyState>
      ) : (
        branches.map((b, i) => (
          <BranchBlock
            key={b.id}
            branch={b}
            first={i === 0}
            last={i === branches.length - 1}
            canManage={canManage}
            onEdit={() => setEditing({ kind: "branch", branch: b })}
            onAddArea={() => setEditing({ kind: "area", area: null, branchId: b.id })}
            onEditArea={(area) => setEditing({ kind: "area", area, branchId: b.id })}
            onAddTable={(areaId) => setEditing({ kind: "table", table: null, areaId })}
            onEditTable={(table) => setEditing({ kind: "table", table, areaId: table.areaId })}
          />
        ))
      )}

      <Dialog open={editing !== null} onOpenChange={(o) => !o && close()}>
        {editing?.kind === "branch" && <BranchForm key={editing.branch?.id ?? "new"} branch={editing.branch} onDone={close} />}
        {editing?.kind === "area" && <AreaForm key={editing.area?.id ?? "new"} area={editing.area} branchId={editing.branchId} branches={branches} onDone={close} />}
        {editing?.kind === "table" && <TableForm key={editing.table?.id ?? "new"} table={editing.table} areaId={editing.areaId} branches={branches} onDone={close} />}
      </Dialog>
    </div>
  );
}

function MoveButtons({ kind, id, name, first, last }: { kind: "branch" | "area" | "table"; id: string; name: string; first: boolean; last: boolean }) {
  const [pending, start] = useTransition();
  const move = (dir: -1 | 1) => start(async () => void (await moveLocation(kind, id, dir)));
  return (
    <>
      <Button variant="ghost" size="icon-sm" aria-label={`Move ${name} up`} disabled={first || pending} onClick={() => move(-1)}>
        <ArrowUp />
      </Button>
      <Button variant="ghost" size="icon-sm" aria-label={`Move ${name} down`} disabled={last || pending} onClick={() => move(1)}>
        <ArrowDown />
      </Button>
    </>
  );
}

function Off() {
  return <StatusBadge tone="neutral">Off</StatusBadge>;
}

function BranchBlock({
  branch: b,
  first,
  last,
  canManage,
  onEdit,
  onAddArea,
  onEditArea,
  onAddTable,
  onEditTable,
}: {
  branch: BranchWithAreas;
  first: boolean;
  last: boolean;
  canManage: boolean;
  onEdit: () => void;
  onAddArea: () => void;
  onEditArea: (a: AreaWithTables) => void;
  onAddTable: (areaId: string) => void;
  onEditTable: (t: TableWithCount) => void;
}) {
  const tables = b.areas.reduce((n, a) => n + a.tables.length, 0);
  return (
    <section className={cn("border bg-card", !b.active && "opacity-70")} aria-labelledby={`loc-b-${b.id}`}>
      <header className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b px-4 py-3">
        <div className="min-w-0">
          <h2 id={`loc-b-${b.id}`} className="flex flex-wrap items-baseline gap-x-2 text-base font-semibold">
            {b.name}
            {b.nameAm && (
              <span lang="am" className="font-normal text-muted-foreground">
                {b.nameAm}
              </span>
            )}
            {!b.active && <Off />}
          </h2>
          <p className="text-xs text-muted-foreground tabular-nums">
            {plural(b.areas.length, "room")} · {plural(tables, "table")} ·{" "}
            <Link href={responsesHref({ branch: b.id })} className="hover:text-foreground hover:underline">
              {plural(b.responses, "response")}
            </Link>
          </p>
        </div>
        <div className="ms-auto flex flex-wrap items-center gap-0.5">
          {canManage && <MoveButtons kind="branch" id={b.id} name={b.name} first={first} last={last} />}
          {canManage && (
            <Button variant="ghost" size="icon-sm" aria-label={`Edit ${b.name}`} onClick={onEdit}>
              <Pencil />
            </Button>
          )}
          {canManage && (
            <DeleteButton
              kind="branch"
              id={b.id}
              name={b.name}
              body={[
                b.areas.length || tables ? `Its ${plural(b.areas.length, "room")} and ${plural(tables, "table")} are deleted too, and their QR codes stop tagging responses.` : "",
                b.responses ? `${keeps(b.responses)} the branch name, but you can’t filter by this branch any more.` : "",
                "To stop using it but keep the filters, switch it off instead.",
              ]}
            />
          )}
          {tables > 0 && (
            <Button size="sm" variant="outline" className="ms-2" asChild>
              <Link href={qrHref("branch", b.id)}>
                <QrCode /> QR codes
              </Link>
            </Button>
          )}
          {canManage && (
            <Button size="sm" variant="outline" className="ms-2" onClick={onAddArea}>
              <Plus /> Add room
            </Button>
          )}
        </div>
      </header>

      {b.areas.length === 0 ? (
        <p className="px-4 py-6 text-sm text-muted-foreground">No rooms or areas yet. Add one, such as “Main hall” or “Garden”.</p>
      ) : (
        <div className="divide-y">
          {b.areas.map((a, i) => (
            <AreaBlock
              key={a.id}
              area={a}
              branchId={b.id}
              first={i === 0}
              last={i === b.areas.length - 1}
              canManage={canManage}
              onEdit={() => onEditArea(a)}
              onAddTable={() => onAddTable(a.id)}
              onEditTable={onEditTable}
            />
          ))}
        </div>
      )}
    </section>
  );
}

function AreaBlock({
  area: a,
  branchId,
  first,
  last,
  canManage,
  onEdit,
  onAddTable,
  onEditTable,
}: {
  area: AreaWithTables;
  branchId: string;
  first: boolean;
  last: boolean;
  canManage: boolean;
  onEdit: () => void;
  onAddTable: () => void;
  onEditTable: (t: TableWithCount) => void;
}) {
  return (
    <div className={cn("px-4 py-3", !a.active && "opacity-70")}>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <div className="min-w-0">
          <h3 className="flex flex-wrap items-baseline gap-x-2 text-sm font-semibold">
            {a.name}
            {a.nameAm && (
              <span lang="am" className="font-normal text-muted-foreground">
                {a.nameAm}
              </span>
            )}
            {!a.active && <Off />}
          </h3>
          <p className="text-xs text-muted-foreground tabular-nums">
            {plural(a.tables.length, "table")} ·{" "}
            <Link href={responsesHref({ branch: branchId, area: a.id })} className="hover:text-foreground hover:underline">
              {plural(a.responses, "response")}
            </Link>
          </p>
        </div>
        <div className="ms-auto flex flex-wrap items-center gap-0.5">
          {canManage && <MoveButtons kind="area" id={a.id} name={a.name} first={first} last={last} />}
          {canManage && (
            <Button variant="ghost" size="icon-sm" aria-label={`Edit ${a.name}`} onClick={onEdit}>
              <Pencil />
            </Button>
          )}
          {canManage && (
            <DeleteButton
              kind="area"
              id={a.id}
              name={a.name}
              body={[
                a.tables.length ? a.tables.length === 1 ? "Its table is deleted too, and its QR code stops tagging responses." : `Its ${a.tables.length} tables are deleted too, and their QR codes stop tagging responses.` : "",
                a.responses ? `${keeps(a.responses)} the room name, but you can’t filter by this room any more.` : "",
                "To stop using it but keep the filters, switch it off instead.",
              ]}
            />
          )}
          {a.tables.length > 0 && (
            <Button size="sm" variant="outline" className="ms-2" asChild>
              <Link href={qrHref("area", a.id)}>
                <QrCode /> QR codes
              </Link>
            </Button>
          )}
          {canManage && (
            <Button size="sm" variant="outline" className="ms-2" onClick={onAddTable}>
              <Plus /> Add tables
            </Button>
          )}
        </div>
      </div>

      {a.tables.length > 0 && (
        <div className="mt-2 overflow-x-auto">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Table</th>
                <th className="w-40">QR link</th>
                <th className="w-28">Responses</th>
                <th className="w-28">Active</th>
                <th className="w-44" />
              </tr>
            </thead>
            <tbody>
              {a.tables.map((t, i) => (
                <TableRow
                  key={`${t.id}:${t.active}`}
                  table={t}
                  branchId={branchId}
                  first={i === 0}
                  last={i === a.tables.length - 1}
                  canManage={canManage}
                  onEdit={() => onEditTable(t)}
                />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function TableRow({
  table: t,
  branchId,
  first,
  last,
  canManage,
  onEdit,
}: {
  table: TableWithCount;
  branchId: string;
  first: boolean;
  last: boolean;
  canManage: boolean;
  onEdit: () => void;
}) {
  const [active, setActive] = useState(t.active);
  const [, start] = useTransition();
  const name = tableName(t.label, null);
  const toggle = (on: boolean) => {
    setActive(on);
    start(async () => {
      const r = await setLocationActive("table", t.id, on).catch(() => ({ ok: false }));
      if (!r.ok) {
        setActive(!on);
        toast.error("Couldn’t save that. Try again.");
      } else toast.success(on ? `${name} switched on` : `${name} switched off`);
    });
  };
  return (
    <tr className={cn(!active && "opacity-60")}>
      <td>
        <span className="font-medium">{name}</span>
        {t.labelAm && (
          <span lang="am" className="ms-2 text-muted-foreground">
            {t.labelAm}
          </span>
        )}
      </td>
      <td>
        <a href={siteUrl(`/feedback?t=${t.code}`)} target="_blank" rel="noreferrer" className="font-mono text-xs text-primary hover:underline" title="Open the form as a guest at this table">
          ?t={t.code} ↗
        </a>
      </td>
      <td className="tabular-nums">
        <Link href={responsesHref({ branch: branchId, area: t.areaId, table: t.id })} className="hover:underline">
          {t.responses}
        </Link>
      </td>
      <td>
        <label className="flex items-center gap-2 text-xs">
          <Switch checked={active} onCheckedChange={toggle} disabled={!canManage} size="sm" aria-label={`${name} active`} />
          {active ? "On" : "Off"}
        </label>
      </td>
      <td>
        <div className="-my-1 flex justify-end gap-0.5">
          <Button variant="ghost" size="icon-sm" aria-label={`QR code for ${name}`} asChild>
            <Link href={qrHref("table", t.id)}>
              <QrCode />
            </Link>
          </Button>
          {canManage && (
            <>
              <MoveButtons kind="table" id={t.id} name={name} first={first} last={last} />
              <Button variant="ghost" size="icon-sm" aria-label={`Edit ${name}`} onClick={onEdit}>
                <Pencil />
              </Button>
              <DeleteButton
                kind="table"
                id={t.id}
                name={name}
                body={[
                  "Its QR code stops tagging responses. Printed cards still open the form.",
                  t.responses ? `${keeps(t.responses)} the table name, but you can’t filter by this table any more.` : "",
                ]}
              />
            </>
          )}
        </div>
      </td>
    </tr>
  );
}

function useDone(state: { ok?: boolean; added?: number } | undefined, msg: string, onDone: () => void) {
  useEffect(() => {
    if (state?.ok) {
      toast.success(state.added && state.added > 1 ? `${state.added} tables added` : msg);
      onDone();
    }
  }, [state, msg, onDone]);
}

function Footer({ pending, onCancel }: { pending: boolean; onCancel: () => void }) {
  return (
    <DialogFooter>
      <Button type="button" variant="outline" onClick={onCancel}>
        Cancel
      </Button>
      <Button type="submit" disabled={pending}>
        {pending && <Loader2 className="animate-spin" />}
        Save
      </Button>
    </DialogFooter>
  );
}

function NameFields({ prefix, name, nameAm, placeholder, placeholderAm }: { prefix: string; name?: string; nameAm?: string | null; placeholder: string; placeholderAm: string }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div className="space-y-2">
        <Label htmlFor={`${prefix}-name`}>Name (English)</Label>
        <Input id={`${prefix}-name`} name="name" defaultValue={name} maxLength={80} required autoFocus placeholder={placeholder} />
      </div>
      <div className="space-y-2">
        <Label htmlFor={`${prefix}-am`}>Name (Amharic, optional)</Label>
        <Input id={`${prefix}-am`} name="nameAm" lang="am" defaultValue={nameAm ?? ""} maxLength={80} placeholder={placeholderAm} />
      </div>
    </div>
  );
}

function BranchForm({ branch, onDone }: { branch: BranchWithAreas | null; onDone: () => void }) {
  const [state, action, pending] = useActionState(saveBranch, undefined);
  useDone(state, branch ? "Branch updated" : "Branch added", onDone);
  return (
    <DialogContent className="sm:max-w-md">
      <form action={action} className="space-y-5">
        <DialogHeader>
          <DialogTitle>{branch ? `Edit ${branch.name}` : "New branch"}</DialogTitle>
          <DialogDescription>A café location. Guests see its name on the form when they scan a table’s QR code.</DialogDescription>
        </DialogHeader>
        {branch && <input type="hidden" name="id" value={branch.id} />}
        <NameFields prefix="lb" name={branch?.name} nameAm={branch?.nameAm} placeholder="Bole" placeholderAm="ቦሌ" />
        <SwitchField name="active" label="Active" hint="Off: its QR codes still open the form, but responses aren’t tagged with this branch." defaultChecked={branch?.active ?? true} />
        {state?.error && <Notice tone="critical">{state.error}</Notice>}
        <Footer pending={pending} onCancel={onDone} />
      </form>
    </DialogContent>
  );
}

function AreaForm({ area, branchId, branches, onDone }: { area: AreaWithTables | null; branchId: string; branches: BranchWithAreas[]; onDone: () => void }) {
  const [state, action, pending] = useActionState(saveArea, undefined);
  useDone(state, area ? "Room updated" : "Room added", onDone);
  return (
    <DialogContent className="sm:max-w-md">
      <form action={action} className="space-y-5">
        <DialogHeader>
          <DialogTitle>{area ? `Edit ${area.name}` : "New room or area"}</DialogTitle>
          <DialogDescription>A part of the branch, such as “Main hall”, “Garden” or “Upstairs”.</DialogDescription>
        </DialogHeader>
        {area && <input type="hidden" name="id" value={area.id} />}
        <NameFields prefix="la" name={area?.name} nameAm={area?.nameAm} placeholder="Garden" placeholderAm="የአትክልት ስፍራ" />
        <div className="space-y-2">
          <Label htmlFor="la-branch">Branch</Label>
          <select id="la-branch" name="branchId" defaultValue={area?.branchId ?? branchId} className="h-9 w-full border bg-background px-2 text-sm">
            {branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        </div>
        <SwitchField name="active" label="Active" hint="Off: its tables’ QR codes still open the form, but responses aren’t tagged with this room." defaultChecked={area?.active ?? true} />
        {state?.error && <Notice tone="critical">{state.error}</Notice>}
        <Footer pending={pending} onCancel={onDone} />
      </form>
    </DialogContent>
  );
}

function TableForm({ table, areaId, branches, onDone }: { table: TableWithCount | null; areaId: string; branches: BranchWithAreas[]; onDone: () => void }) {
  const [state, action, pending] = useActionState(saveTable, undefined);
  useDone(state, table ? "Table updated" : "Table added", onDone);
  return (
    <DialogContent className="sm:max-w-md">
      <form action={action} className="space-y-5">
        <DialogHeader>
          <DialogTitle>{table ? `Edit ${tableName(table.label, null)}` : "Add tables"}</DialogTitle>
          <DialogDescription>
            {table ? "The QR code stays the same, so printed cards keep working." : "Each table gets its own QR code. Guests who scan it are tagged with this table, room and branch."}
          </DialogDescription>
        </DialogHeader>
        {table && <input type="hidden" name="id" value={table.id} />}
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="lt-label">{table ? "Label" : "Label or range"}</Label>
            <Input id="lt-label" name="label" defaultValue={table?.label} maxLength={40} required autoFocus placeholder={table ? "12" : "1–12"} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="lt-am">Label (Amharic, optional)</Label>
            <Input id="lt-am" name="labelAm" lang="am" defaultValue={table?.labelAm ?? ""} maxLength={40} />
          </div>
        </div>
        <p className="-mt-2 text-xs text-muted-foreground">
          A number shows as “Table 12” (“ጠረጴዛ 12” in Amharic). A name like “Window 3” shows as written.
          {!table && " Write a range like 1–12 to add several numbered tables at once."}
        </p>
        <div className="space-y-2">
          <Label htmlFor="lt-area">Room</Label>
          <select id="lt-area" name="areaId" defaultValue={table?.areaId ?? areaId} className="h-9 w-full border bg-background px-2 text-sm">
            {branches.map((b) => (
              <optgroup key={b.id} label={b.name}>
                {b.areas.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </div>
        <SwitchField name="active" label="Active" hint="Off: the QR code still opens the form, but responses aren’t tagged with this table." defaultChecked={table?.active ?? true} />
        {state?.error && <Notice tone="critical">{state.error}</Notice>}
        <Footer pending={pending} onCancel={onDone} />
      </form>
    </DialogContent>
  );
}

function DeleteButton({ kind, id, name, body }: { kind: "branch" | "area" | "table"; id: string; name: string; body: string[] }) {
  const [pending, start] = useTransition();
  const what = kind === "area" ? "room" : kind;
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant="ghost" size="icon-sm" aria-label={`Delete ${name}`} disabled={pending} className="hover:text-destructive">
          <Trash2 />
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete “{name}”?</AlertDialogTitle>
          <AlertDialogDescription>{body.filter(Boolean).join(" ")}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            onClick={() =>
              start(async () => {
                await deleteLocation(kind, id);
                toast.success(`${what[0].toUpperCase()}${what.slice(1)} deleted`);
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
